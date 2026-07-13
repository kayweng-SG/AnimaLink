import { describe, expect, it } from 'vitest';
import { generateRagReply } from '@/lib/rag/generateRagReply';
import type { PetRagContext } from '@/lib/rag/ragTypes';
import { matchExternalCorpus } from '@/lib/rag/externalCorpusSnippets';

const baseContext: PetRagContext = {
  petName: 'Mega',
  lifeStage: 'ADULT',
  mbtiType: 'ESTP',
  todayPhysioScore: 3.5,
  todayEmotionScore: 4,
  activityBaseline: 3.8,
  emotionBaseline: 4.1,
  openAlertCount: 0,
  recentAlertTitles: [],
  streakDays: 5,
};

describe('generateRagReply', () => {
  it('includes pet name and disclaimer', () => {
    const reply = generateRagReply('最近散步變少', baseContext, []);
    expect(reply.content).toContain('Mega');
    expect(reply.content).toContain('不能取代獸醫診斷');
    expect(reply.citations[0].source).toBe('first_party');
  });

  it('mentions open alerts when present', () => {
    const reply = generateRagReply('怎麼辦', {
      ...baseContext,
      openAlertCount: 2,
      recentAlertTitles: ['活動量異常'],
    }, []);
    expect(reply.content).toContain('2 則開啟中的異常預警');
  });
});

describe('matchExternalCorpus', () => {
  it('matches anxiety-related queries to PetTalk snippets', () => {
    const hits = matchExternalCorpus('狗狗分離焦慮怎麼辦');
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0].source).toBe('PetTalk');
  });
});
