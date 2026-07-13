import { describe, expect, it } from 'vitest';
import {
  buildOpenAiRagMessages,
  buildRagPromptCacheKey,
  getRagStaticPromptTokenEstimate,
  RAG_PROMPT_CACHE_MIN_TOKENS,
  RAG_STATIC_SYSTEM_PROMPT,
} from '@shared/ragPromptCache';

describe('ragPromptCache', () => {
  it('static system prompt meets OpenAI cache token threshold', () => {
    const estimate = getRagStaticPromptTokenEstimate();
    expect(estimate).toBeGreaterThanOrEqual(RAG_PROMPT_CACHE_MIN_TOKENS);
    expect(RAG_STATIC_SYSTEM_PROMPT).toContain('C-BARQ');
    expect(RAG_STATIC_SYSTEM_PROMPT).toContain('PET-MBTI');
    expect(RAG_STATIC_SYSTEM_PROMPT).toContain('專業親切');
  });

  it('places static system before dynamic system and user message', () => {
    const messages = buildOpenAiRagMessages({
      context: { petName: 'Mega', lifeStage: 'ADULT' },
      citations: [],
      userMessage: '最近活動量下降',
    });

    expect(messages).toHaveLength(3);
    expect(messages[0].role).toBe('system');
    expect(messages[0].content).toBe(RAG_STATIC_SYSTEM_PROMPT);
    expect(messages[1].role).toBe('system');
    expect(messages[1].content).toContain('Mega');
    expect(messages[2]).toEqual({
      role: 'user',
      content: '最近活動量下降',
    });
  });

  it('builds stable cache key per pet', () => {
    expect(buildRagPromptCacheKey('pet-1', 'user-abc')).toBe(
      'animalink-rag-v1-pet-1-user-abc',
    );
    expect(buildRagPromptCacheKey('pet-1', 'user-abc')).toBe(
      buildRagPromptCacheKey('pet-1', 'user-abc'),
    );
  });
});
