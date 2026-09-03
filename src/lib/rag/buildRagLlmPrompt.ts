import type { PetRagContext, RagCitation } from '@/lib/rag/ragTypes';
import {
  buildOpenAiRagMessages,
  buildRagDynamicSystemContext,
  buildRagPromptCacheKey,
  RAG_STATIC_SYSTEM_PROMPT,
} from '@shared/ragPromptCache';

function toContextPayload(context: PetRagContext) {
  return {
    petName: context.petName,
    lifeStage: context.lifeStage,
    mbtiType: context.mbtiType,
    todayPhysioScore: context.todayPhysioScore,
    todayEmotionScore: context.todayEmotionScore,
    activityBaseline: context.activityBaseline,
    emotionBaseline: context.emotionBaseline,
    openAlertCount: context.openAlertCount,
    recentAlertTitles: context.recentAlertTitles,
    streakDays: context.streakDays,
  };
}

function toCitationPayload(citations: RagCitation[]) {
  return citations.map((cite) => ({
    source: cite.source,
    title: cite.title,
    excerpt: cite.excerpt,
    locale: cite.locale,
    chunkId: cite.chunkId,
  }));
}

/** @deprecated 請改用 buildOpenAiRagMessages；保留相容測試 */
export function buildRagSystemPrompt(
  context: PetRagContext,
  citations: RagCitation[],
): string {
  return [
    RAG_STATIC_SYSTEM_PROMPT,
    buildRagDynamicSystemContext(toContextPayload(context), toCitationPayload(citations)),
  ].join('\n\n');
}

export function buildRagUserPrompt(userMessage: string): string {
  return userMessage.trim();
}

export {
  buildOpenAiRagMessages,
  buildRagDynamicSystemContext,
  buildRagPromptCacheKey,
  getRagStaticPromptTokenEstimate,
  RAG_PROMPT_CACHE_MIN_TOKENS,
  RAG_STATIC_SYSTEM_PROMPT,
} from '@shared/ragPromptCache';

export function buildOpenAiRagMessagesFromContext(
  context: PetRagContext,
  citations: RagCitation[],
  userMessage: string,
) {
  return buildOpenAiRagMessages({
    context: toContextPayload(context),
    citations: toCitationPayload(citations),
    userMessage,
  });
}

export function buildRagPromptCacheKeyForPet(
  petId: string,
  userId?: string,
): string {
  return buildRagPromptCacheKey(petId, userId);
}
