// Supabase Edge Function: 雙軌 RAG SSE 串流（需設定 OPENAI_API_KEY）
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import {
  buildOpenAiRagMessages,
  buildRagPromptCacheKey,
  type RagCitationPayload,
  type RagContextPayload,
} from '../../../shared/ragPromptCache.ts';
import {
  clampRagUserMessage,
  isValidUuid,
  parsePositiveInt,
  RAG_DEFAULT_HOURLY_REQUEST_LIMIT,
  RAG_DEFAULT_MAX_COMPLETION_TOKENS,
  validateRagUserMessage,
} from '../../../shared/ragLimits.ts';
import {
  computeStreakFromObservationTimes,
  computeTodayScoresFromObservations,
} from '../../../shared/ragPetContextEdge.ts';
import { buildRetrievalQuery } from '../../../shared/rag/expandComplaint.ts';
import { retrievalModuleFor } from '../../../shared/rag/retrievalModule.ts';
import {
  rerankByCitationFeedback,
  type ChunkFeedbackStat,
} from '../../../shared/rag/citationFeedbackRank.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
};

type RagStreamRequest = {
  message?: string;
  petId?: string;
};

function sseEvent(
  payload: Record<string, string | number | RagCitationPayload[]>,
): string {
  return `data: ${JSON.stringify(payload)}\n\n`;
}

function jsonError(message: string, status: number, debug?: string): Response {
  const exposeDebug = Deno.env.get('RAG_DEBUG') === 'true';
  return new Response(
    JSON.stringify({
      success: false,
      data: null,
      error: {
        code: status,
        message,
        debug: exposeDebug ? (debug ?? null) : null,
      },
      // 相容舊客戶端
      status: 'error',
      code: status,
      message,
      debug: exposeDebug ? (debug ?? null) : null,
    }),
    {
      status,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    },
  );
}

function computeLifeStage(birthDate: string | null | undefined): string {
  if (!birthDate) return 'ADULT';
  const ageYears =
    (Date.now() - new Date(birthDate).getTime()) / (365.25 * 24 * 3600 * 1000);
  if (ageYears < 1) return 'PUPPY';
  if (ageYears >= 7) return 'SENIOR';
  return 'ADULT';
}

async function assertPetBinding(
  supabase: ReturnType<typeof createClient>,
  petId: string,
): Promise<boolean> {
  const { data, error } = await supabase.rpc('user_has_pet_binding', {
    p_pet_id: petId,
  });
  if (error) return false;
  return data === true;
}

async function countHourlyRagRequests(
  supabase: ReturnType<typeof createClient>,
  userId: string,
): Promise<number> {
  const since = new Date(Date.now() - 3_600_000).toISOString();
  const { count, error } = await supabase
    .from('rag_message')
    .select('id, rag_conversation!inner(user_id)', { count: 'exact', head: true })
    .eq('role', 'user')
    .eq('rag_conversation.user_id', userId)
    .gte('create_date', since);

  if (error) return 0;
  return count ?? 0;
}

async function assembleServerPetContext(
  supabase: ReturnType<typeof createClient>,
  petId: string,
): Promise<RagContextPayload> {
  const dayStart = new Date();
  dayStart.setHours(0, 0, 0, 0);
  const streakSince = new Date();
  streakSince.setDate(streakSince.getDate() - 60);
  streakSince.setHours(0, 0, 0, 0);

  const [
    profileResult,
    mbtiResult,
    baselinesResult,
    alertsResult,
    observationsResult,
    streakObservationsResult,
  ] = await Promise.all([
      supabase
        .from('pet_profile')
        .select('name, birth_date')
        .eq('id', petId)
        .maybeSingle(),
      supabase
        .from('pet_mbti_profile')
        .select('mbti_type')
        .eq('pet_id', petId)
        .is('effective_to', null)
        .order('effective_from', { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from('pet_metric_baseline')
        .select('metric_key, baseline_mean')
        .eq('pet_id', petId)
        .eq('window_days', 14),
      supabase
        .from('alert_event')
        .select('guidance_title, metric_key')
        .eq('pet_id', petId)
        .eq('status', 'open')
        .order('create_date', { ascending: false })
        .limit(3),
      supabase
        .from('behavior_observation')
        .select('sub_category, value_rating, value_numeric, verification_status')
        .eq('pet_id', petId)
        .gte('observed_at', dayStart.toISOString())
        .is('delete_date', null),
      supabase
        .from('behavior_observation')
        .select('observed_at')
        .eq('pet_id', petId)
        .gte('observed_at', streakSince.toISOString())
        .is('delete_date', null)
        .order('observed_at', { ascending: false }),
    ]);

  const baselineMap = new Map(
    (baselinesResult.data ?? []).map((row) => [
      row.metric_key,
      row.baseline_mean,
    ]),
  );

  const alerts = alertsResult.data ?? [];
  const todayScores = computeTodayScoresFromObservations(
    observationsResult.data ?? [],
  );
  const streakDays = computeStreakFromObservationTimes(
    (streakObservationsResult.data ?? [])
      .map((row) => row.observed_at)
      .filter((value): value is string => Boolean(value)),
  );

  return {
    petName: profileResult.data?.name ?? '寵物',
    lifeStage: computeLifeStage(profileResult.data?.birth_date),
    mbtiType: mbtiResult.data?.mbti_type ?? null,
    todayPhysioScore: todayScores.physioScore,
    todayEmotionScore: todayScores.emotionScore,
    activityBaseline: baselineMap.get('activity_level') ?? null,
    emotionBaseline: baselineMap.get('emotion_level') ?? null,
    openAlertCount: alerts.length,
    recentAlertTitles: alerts.map(
      (alert) => alert.guidance_title ?? alert.metric_key ?? '異常預警',
    ),
    streakDays,
  };
}

async function embedQuery(
  apiKey: string,
  text: string,
): Promise<number[] | null> {
  try {
    const resp = await fetch('https://api.openai.com/v1/embeddings', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'text-embedding-3-small',
        input: text,
        dimensions: 384,
        encoding_format: 'float',
      }),
    });
    if (!resp.ok) return null;
    const payload = (await resp.json()) as {
      data?: Array<{ embedding?: number[] }>;
    };
    const vec = payload.data?.[0]?.embedding;
    if (!vec || vec.length !== 384) return null;
    return vec;
  } catch {
    return null;
  }
}

type KnowledgeChunkMatchRow = {
  id?: string;
  content?: string | null;
  metadata?: Record<string, unknown> | null;
  module?: string | null;
  source?: string | null;
  similarity?: number | null;
};

async function retrieveServerCitations(
  supabase: ReturnType<typeof createClient>,
  query: string,
  apiKey: string,
  userId: string,
): Promise<RagCitationPayload[]> {
  try {
    const module = retrievalModuleFor(query);
    const embedInput = buildRetrievalQuery(query);
    const embedding = await embedQuery(apiKey, embedInput);
    if (!embedding) return [];

    const { data, error } = await supabase.rpc('match_knowledge_chunks', {
      query_embedding: `[${embedding.join(',')}]`,
      match_count: 12,
      filter_module: module,
    });
    if (error || !data) return [];

    const candidates = (data as KnowledgeChunkMatchRow[]).map((row) => {
      const meta = row.metadata ?? {};
      const titleRaw = meta.article_title;
      const title =
        typeof titleRaw === 'string' && titleRaw.trim()
          ? titleRaw.trim()
          : (row.source ?? '專業語料');
      return {
        chunkId: row.id,
        similarity: row.similarity ?? 0,
        citation: {
          source: row.source ?? `module_${row.module ?? module}`,
          title,
          excerpt: (row.content ?? '').slice(0, 400),
          locale: 'zh-TW',
          chunkId: row.id,
        } satisfies RagCitationPayload,
      };
    });

    let stats: ChunkFeedbackStat[] = [];
    try {
      const { data: statRows } = await supabase.rpc(
        'get_rag_chunk_feedback_stats',
        { p_user_id: userId },
      );
      stats = ((statRows ?? []) as Array<{
        chunk_id?: string;
        user_up?: number;
        user_down?: number;
        global_up?: number;
        global_down?: number;
      }>)
        .filter((row) => typeof row.chunk_id === 'string' && row.chunk_id)
        .map((row) => ({
          chunkId: row.chunk_id as string,
          userUp: Number(row.user_up ?? 0),
          userDown: Number(row.user_down ?? 0),
          globalUp: Number(row.global_up ?? 0),
          globalDown: Number(row.global_down ?? 0),
        }));
    } catch {
      stats = [];
    }

    return rerankByCitationFeedback(candidates, stats, 5).map(
      (row) => row.citation,
    );
  } catch {
    return [];
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonError('Method not allowed', 405);
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return jsonError('請先登入後再使用 AI 諮詢', 401);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
  if (!supabaseUrl || !supabaseAnonKey) {
    return jsonError('服務設定不完整', 503);
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return jsonError('登入已失效，請重新登入', 401);
  }

  if (!user.email_confirmed_at) {
    return jsonError('請先完成電子郵件驗證後再使用 AI 諮詢', 403);
  }

  const apiKey = Deno.env.get('OPENAI_API_KEY');
  if (!apiKey) {
    return jsonError('OPENAI_API_KEY 尚未設定', 503);
  }

  let body: RagStreamRequest;
  try {
    body = await req.json();
  } catch {
    return jsonError('無效的請求內容', 400);
  }

  const petId = body.petId?.trim();
  if (!petId || !isValidUuid(petId)) {
    return jsonError('請提供有效的 petId', 400);
  }

  const validationError = validateRagUserMessage(body.message ?? '');
  if (validationError) {
    return jsonError(validationError, 400);
  }

  const userMessage = clampRagUserMessage(body.message ?? '');

  const hasBinding = await assertPetBinding(supabase, petId);
  if (!hasBinding) {
    return jsonError('你沒有此寵物的存取權限', 403);
  }

  const hourlyLimit = parsePositiveInt(
    Deno.env.get('RAG_HOURLY_REQUEST_LIMIT'),
    RAG_DEFAULT_HOURLY_REQUEST_LIMIT,
  );
  const recentCount = await countHourlyRagRequests(supabase, user.id);
  if (recentCount >= hourlyLimit) {
    return jsonError(
      `AI 諮詢請求過於頻繁，請稍後再試（每小時上限 ${hourlyLimit} 次）`,
      429,
    );
  }

  const [serverContext, serverCitations] = await Promise.all([
    assembleServerPetContext(supabase, petId),
    retrieveServerCitations(supabase, userMessage, apiKey, user.id),
  ]);

  const promptCacheKey = buildRagPromptCacheKey(petId, user.id);
  const cacheKeyPrefix = Deno.env.get('OPENAI_PROMPT_CACHE_PREFIX');
  const prompt_cache_key = cacheKeyPrefix
    ? `${cacheKeyPrefix}-${promptCacheKey}`
    : promptCacheKey;

  const maxTokens = parsePositiveInt(
    Deno.env.get('OPENAI_MAX_TOKENS'),
    RAG_DEFAULT_MAX_COMPLETION_TOKENS,
  );

  const messages = buildOpenAiRagMessages({
    context: serverContext,
    citations: serverCitations,
    userMessage,
  });

  const upstream = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: Deno.env.get('OPENAI_MODEL') ?? 'gpt-4o-mini',
      stream: true,
      stream_options: { include_usage: true },
      temperature: 0.4,
      max_tokens: maxTokens,
      prompt_cache_key,
      messages,
    }),
  });

  if (!upstream.ok) {
    const detail = await upstream.text();
    return jsonError(
      '上游模型服務異常，請稍後再試',
      502,
      detail.slice(0, 200),
    );
  }

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  const stream = new ReadableStream({
    async start(controller) {
      const reader = upstream.body?.getReader();
      if (!reader) {
        controller.enqueue(
          encoder.encode(sseEvent({ type: 'error', message: '上游回應為空' })),
        );
        controller.close();
        return;
      }

      let buffer = '';
      let cachedTokens = 0;
      let promptTokens = 0;
      let completionTokens = 0;

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith('data:')) continue;
            const payload = trimmed.slice(5).trim();
            if (!payload || payload === '[DONE]') continue;

            try {
              const parsed = JSON.parse(payload) as {
                choices?: Array<{ delta?: { content?: string } }>;
                usage?: {
                  prompt_tokens?: number;
                  completion_tokens?: number;
                  prompt_tokens_details?: { cached_tokens?: number };
                };
              };

              const usage = parsed.usage;
              if (usage) {
                promptTokens = usage.prompt_tokens ?? promptTokens;
                completionTokens =
                  usage.completion_tokens ?? completionTokens;
                cachedTokens =
                  usage.prompt_tokens_details?.cached_tokens ?? cachedTokens;
              }

              const text = parsed.choices?.[0]?.delta?.content;
              if (text) {
                controller.enqueue(encoder.encode(sseEvent({ type: 'chunk', text })));
              }
            } catch {
              // ignore malformed upstream chunks
            }
          }
        }

        controller.enqueue(
          encoder.encode(
            sseEvent({
              type: 'done',
              cached_tokens: cachedTokens,
              prompt_tokens: promptTokens,
              completion_tokens: completionTokens,
              citations: serverCitations,
            }),
          ),
        );
      } catch {
        controller.enqueue(
          encoder.encode(
            sseEvent({
              type: 'error',
              message: '串流中斷，請稍後再試',
            }),
          ),
        );
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      ...corsHeaders,
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
});
