import type { SupabaseClient } from '@supabase/supabase-js';
import { validateRagUserMessage } from '@shared/ragLimits';
import { assemblePetContext } from '@/lib/rag/assemblePetContext';
import { generateRagReply } from '@/lib/rag/generateRagReply';
import { retrieveKnowledgeCitations } from '@/lib/rag/retrieveKnowledgeCitations';
import { streamRagReplyToCompletion } from '@/lib/rag/streamRagReply';
import {
  formatRedInterceptContent,
  isTriageConfigured,
  triageQuery,
} from '@/lib/triage/triageQuery';
import type { RagMessageRow } from '@/types/database';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { Database, PetRow } from '@/types/database';

const REQUEST_TIMEOUT_MS = 15_000;

export async function createRagConversation(
  supabase: SupabaseClient<Database>,
  petId: string,
  userId: string,
  title?: string,
): Promise<string> {
  const { data, error } = await withTimeout(
    supabase
      .from('rag_conversation')
      .insert({
        pet_id: petId,
        user_id: userId,
        title: title ?? '寵物諮詢',
      })
      .select('id')
      .single(),
    REQUEST_TIMEOUT_MS,
    '建立對話逾時',
  );

  if (error) throw error;
  if (!data) throw new Error('對話建立失敗');
  return data.id;
}

export async function fetchRagMessages(
  supabase: SupabaseClient<Database>,
  conversationId: string,
): Promise<RagMessageRow[]> {
  const { data, error } = await withTimeout(
    supabase
      .from('rag_message')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('create_date', { ascending: true }),
    REQUEST_TIMEOUT_MS,
    '讀取對話逾時',
  );

  if (error) throw error;
  return data ?? [];
}

export async function sendRagMessage(
  supabase: SupabaseClient<Database>,
  params: {
    conversationId: string;
    pet: PetRow;
    userMessage: string;
    onStreamChunk?: (partialContent: string) => void;
  },
): Promise<{
  userMsg: RagMessageRow;
  assistantMsg: RagMessageRow;
  streamSource: 'remote' | 'local';
  cacheMeta?: {
    cachedTokens: number | null;
    promptTokens: number | null;
    completionTokens: number | null;
  };
}> {
  const { conversationId, pet, userMessage, onStreamChunk } = params;

  try {
    const validationError = validateRagUserMessage(userMessage);
    if (validationError) throw new Error(validationError);

    const trimmed = userMessage.trim();

    const { data: userMsg, error: userError } = await withTimeout(
      supabase
        .from('rag_message')
        .insert({
          conversation_id: conversationId,
          role: 'user',
          content: trimmed,
          citations: [],
          locale: 'zh-TW',
        })
        .select('*')
        .single(),
      REQUEST_TIMEOUT_MS,
      '送出訊息逾時',
    );

    if (userError) throw userError;
    if (!userMsg) throw new Error('訊息送出失敗');

    // Lab Red-Light: RED + intercepted → short-circuit (skip rag-stream).
    if (isTriageConfigured()) {
      try {
        const triage = await withTimeout(
          triageQuery({
            question: trimmed,
            species: 'unknown',
            client_request_id: userMsg.id,
          }),
          REQUEST_TIMEOUT_MS,
          '急症分流逾時',
        );
        const status = (triage.red_light_status ?? '').toUpperCase();
        if (triage.intercepted && status === 'RED') {
          const content = formatRedInterceptContent(triage);
          onStreamChunk?.(content);
          const { data: assistantMsg, error: assistantError } = await withTimeout(
            supabase
              .from('rag_message')
              .insert({
                conversation_id: conversationId,
                role: 'assistant',
                content,
                citations: [],
                locale: 'zh-TW',
              })
              .select('*')
              .single(),
            REQUEST_TIMEOUT_MS,
            '生成回覆逾時',
          );
          if (assistantError) throw assistantError;
          if (!assistantMsg) throw new Error('回覆生成失敗');
          return {
            userMsg,
            assistantMsg,
            streamSource: 'local',
          };
        }
      } catch {
        // Triage optional: failures fall through to normal RAG.
      }
    }

    const [context, citations, sessionResult] = await Promise.all([
      assemblePetContext(supabase, pet),
      retrieveKnowledgeCitations(supabase, trimmed),
      supabase.auth.getSession(),
    ]);

    const streamResult = onStreamChunk
      ? await streamRagReplyToCompletion(
          {
            userMessage: trimmed,
            context,
            citations,
            petId: pet.id,
            userId: sessionResult.data.session?.user?.id ?? null,
          },
          onStreamChunk,
          { accessToken: sessionResult.data.session?.access_token ?? null },
        )
      : null;

    const reply =
      streamResult?.reply ??
      generateRagReply(trimmed, context, citations);

    const { data: assistantMsg, error: assistantError } = await withTimeout(
      supabase
        .from('rag_message')
        .insert({
          conversation_id: conversationId,
          role: 'assistant',
          content: reply.content,
          citations: reply.citations,
          locale: reply.locale,
        })
        .select('*')
        .single(),
      REQUEST_TIMEOUT_MS,
      '生成回覆逾時',
    );

    if (assistantError) throw assistantError;
    if (!assistantMsg) throw new Error('回覆生成失敗');

    return {
      userMsg,
      assistantMsg,
      streamSource: streamResult?.streamSource ?? 'local',
      cacheMeta: streamResult?.cacheMeta,
    };
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法完成對話'));
  }
}

export async function submitRagFeedback(
  supabase: SupabaseClient<Database>,
  params: {
    messageId: string;
    userId: string;
    rating: 'up' | 'down';
    correctionNote?: string;
  },
): Promise<void> {
  const { messageId, userId, rating, correctionNote } = params;

  const { error } = await withTimeout(
    supabase.from('rag_feedback').upsert(
      {
        message_id: messageId,
        user_id: userId,
        rating,
        correction_note: correctionNote ?? null,
      },
      { onConflict: 'message_id,user_id' },
    ),
    REQUEST_TIMEOUT_MS,
    '回饋送出逾時',
  );

  if (error) throw error;
}

export async function fetchLatestRagConversation(
  supabase: SupabaseClient<Database>,
  petId: string,
  userId: string,
): Promise<{ id: string; createDate: string | null } | null> {
  const { data, error } = await withTimeout(
    supabase
      .from('rag_conversation')
      .select('id, create_date')
      .eq('pet_id', petId)
      .eq('user_id', userId)
      .is('delete_date', null)
      .order('create_date', { ascending: false })
      .limit(1)
      .maybeSingle(),
    REQUEST_TIMEOUT_MS,
    '讀取對話紀錄逾時',
  );

  if (error) throw error;
  if (!data) return null;
  return { id: data.id, createDate: data.create_date ?? null };
}

const RAG_RESUME_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

export async function resumeOrCreateRagConversation(
  supabase: SupabaseClient<Database>,
  petId: string,
  userId: string,
  petName: string,
): Promise<{ conversationId: string; resumed: boolean }> {
  const latest = await fetchLatestRagConversation(supabase, petId, userId);

  if (latest?.createDate) {
    const age = Date.now() - new Date(latest.createDate).getTime();
    if (age >= 0 && age <= RAG_RESUME_WINDOW_MS) {
      return { conversationId: latest.id, resumed: true };
    }
  }

  const conversationId = await createRagConversation(
    supabase,
    petId,
    userId,
    `${petName} 諮詢`,
  );
  return { conversationId, resumed: false };
}

export async function fetchRagFeedbackByMessageIds(
  supabase: SupabaseClient<Database>,
  userId: string,
  messageIds: string[],
): Promise<
  Record<string, { rating: 'up' | 'down'; correctionNote: string | null }>
> {
  if (messageIds.length === 0) return {};

  const { data, error } = await withTimeout(
    supabase
      .from('rag_feedback')
      .select('message_id, rating, correction_note')
      .eq('user_id', userId)
      .in('message_id', messageIds),
    REQUEST_TIMEOUT_MS,
    '讀取回饋逾時',
  );

  if (error) throw error;

  const map: Record<
    string,
    { rating: 'up' | 'down'; correctionNote: string | null }
  > = {};
  for (const row of data ?? []) {
    map[row.message_id] = {
      rating: row.rating as 'up' | 'down',
      correctionNote: row.correction_note ?? null,
    };
  }
  return map;
}
