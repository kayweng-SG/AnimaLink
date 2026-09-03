import { describe, expect, it } from 'vitest';
import {
  TRIAGE_DISCLAIMER,
  evaluateChatTriage,
  formatRedInterceptContent,
} from '@/lib/triage/localRedLight';
import type { RedLightResult } from '@shared/redLight/types';

describe('evaluateChatTriage', () => {
  it('intercepts a genuine poisoning described in Traditional Chinese', async () => {
    // 「老鼠藥」本身不在規則裡；「誤食毒物」才是紅燈片語。正規化後須與簡體同判。
    const result = await evaluateChatTriage('狗狗誤食毒物，還在嘔吐');

    expect(result.status).toBe('RED');
    expect(result.intercept).toBe(true);
    expect(result.matchedRedFlags).toContain('誤食毒物');
  });

  it('loads the full alias list so plant poisonings are caught', async () => {
    const result = await evaluateChatTriage('Cat ate tulip bulb');

    expect(result.alerts.some((alert) => alert.code === 'aspca_toxic_plant')).toBe(
      true,
    );
  });

  it('leaves ordinary questions to the normal RAG path', async () => {
    const result = await evaluateChatTriage('狗狗每天應該散步多久比較好？');

    expect(result.status).toBe('GREEN');
    expect(result.intercept).toBe(false);
  });

  it('does not intercept everyday wording that used to hit scrape fragments', async () => {
    const result = await evaluateChatTriage('My dog ate his dinner today');

    expect(result.intercept).toBe(false);
  });

  it('stays species-agnostic so cat-only plants still match', async () => {
    // pet_profile 沒有物種欄位；若硬填 dog，僅對貓有毒的植物會漏掉。
    const result = await evaluateChatTriage(
      'My pet ate Hemerocallis graminea from the garden',
    );

    expect(result.status).toBe('RED');
    expect(result.matchedRedFlags).toEqual(['Hemerocallis graminea']);
  });
});

describe('formatRedInterceptContent', () => {
  const baseResult: RedLightResult = {
    status: 'RED',
    intercept: true,
    alerts: [],
    matchedRedFlags: ['吃了老鼠藥', '嘔吐'],
    elapsedMs: 1,
    recommendation: 'Go to the emergency vet now.',
    recommendationZh: '立即送急診，並致電動物毒物中心。',
    recommendationEn: 'Go to the emergency vet now.',
    llmRequired: false,
    evaluatedAt: '2026-09-02T00:00:00.000Z',
  };

  it('leads with the red badge and carries the recommendation', () => {
    const content = formatRedInterceptContent(baseResult);

    expect(content.startsWith('【紅燈 RED】紅燈 = 緊急，先送醫')).toBe(true);
    expect(content).toContain('立即送急診，並致電動物毒物中心。');
    expect(content).toContain('辨識訊號：吃了老鼠藥、嘔吐');
    expect(content.endsWith(TRIAGE_DISCLAIMER)).toBe(true);
  });

  it('omits the signal line when nothing specific matched', () => {
    const content = formatRedInterceptContent({
      ...baseResult,
      matchedRedFlags: [],
    });

    expect(content).not.toContain('辨識訊號');
    expect(content.endsWith(TRIAGE_DISCLAIMER)).toBe(true);
  });
});
