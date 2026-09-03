import { describe, expect, it } from 'vitest';
import { buildRagSystemPrompt } from '@/lib/rag/buildRagLlmPrompt';
import { parseRagSseBuffer } from '@/lib/rag/parseRagSse';
import { buildRagStreamHeaders } from '@/lib/rag/streamRagReply';
import type { PetRagContext } from '@/lib/rag/ragTypes';

const baseContext: PetRagContext = {
  petName: 'Mega',
  lifeStage: 'ADULT',
  mbtiType: 'ESTP',
  todayPhysioScore: 3.5,
  todayEmotionScore: 4,
  activityBaseline: 3.8,
  emotionBaseline: 4.1,
  openAlertCount: 1,
  recentAlertTitles: ['活動量異常'],
  streakDays: 5,
};

describe('buildRagSystemPrompt', () => {
  it('includes defensive boundary, pet context and citations', () => {
    const prompt = buildRagSystemPrompt(baseContext, [
      {
        source: 'PetTalk',
        title: '分離焦慮',
        excerpt: '提供安全窩點並漸進離開練習。',
        locale: 'zh-TW',
      },
    ]);

    expect(prompt).toContain('MUST NOT be used to infer');
    expect(prompt).toContain('Mega');
    expect(prompt).toContain('活動量異常');
    expect(prompt).toContain('[PetTalk] 分離焦慮');
  });
});

describe('parseRagSseBuffer', () => {
  it('parses chunk and done events', () => {
    const buffer =
      'data: {"type":"chunk","text":"你好"}\n\n' +
      'data: {"type":"chunk","text":"世界"}\n\n' +
      'data: {"type":"done"}\n\n';

    const { events, remainder } = parseRagSseBuffer(buffer);

    expect(events).toEqual([
      { type: 'chunk', text: '你好' },
      { type: 'chunk', text: '世界' },
      { type: 'done' },
    ]);
    expect(remainder).toBe('');
  });

  it('keeps incomplete block in remainder', () => {
    const { events, remainder } = parseRagSseBuffer(
      'data: {"type":"chunk","text":"部',
    );

    expect(events).toEqual([]);
    expect(remainder).toContain('data:');
  });
});

describe('buildRagStreamHeaders', () => {
  it('includes apikey and authorization when provided', () => {
    const headers = buildRagStreamHeaders('token-abc');
    expect(headers.Authorization).toBe('Bearer token-abc');
    expect(headers.Accept).toBe('text/event-stream');
  });
});

describe('parseRagSseBuffer cache usage', () => {
  it('parses done event with cached_tokens', () => {
    const { events } = parseRagSseBuffer(
      'data: {"type":"done","cached_tokens":512,"prompt_tokens":1200,"completion_tokens":180}\n\n',
    );

    expect(events[0]).toEqual({
      type: 'done',
      cachedTokens: 512,
      promptTokens: 1200,
      completionTokens: 180,
    });
  });

  it('parses done citations with chunkId', () => {
    const { events } = parseRagSseBuffer(
      'data: {"type":"done","citations":[{"source":"Merck","title":"Otitis","excerpt":"ear","locale":"zh-TW","chunkId":"otitis-1"}]}\n\n',
    );

    expect(events[0]).toMatchObject({
      type: 'done',
      citations: [{ title: 'Otitis', chunkId: 'otitis-1' }],
    });
  });
});
