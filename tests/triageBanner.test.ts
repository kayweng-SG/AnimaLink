import { describe, expect, it } from 'vitest';
import { TRIAGE_DISCLAIMER } from '@/lib/triage/localRedLight';
import {
  formatRedInterceptContent,
  formatTriagePrefix,
  parseTriageMessage,
} from '@/lib/triage/triageBanner';
import type { RedLightResult } from '@shared/redLight/types';

const redResult: RedLightResult = {
  status: 'RED',
  intercept: true,
  alerts: [],
  matchedRedFlags: ['誤食毒物', '嘔吐'],
  elapsedMs: 1,
  recommendation: 'Go to the emergency vet now.',
  recommendationZh: '立即送急診，並致電動物毒物中心。',
  recommendationEn: 'Go to the emergency vet now.',
  llmRequired: false,
  evaluatedAt: '2026-09-02T00:00:00.000Z',
};

const yellowResult: RedLightResult = {
  ...redResult,
  status: 'YELLOW',
  intercept: false,
  matchedRedFlags: ['吃了洋葱/蒜'],
  recommendationZh: '盡快諮詢獸醫，並持續觀察精神與嘔吐。',
  llmRequired: true,
};

const greenResult: RedLightResult = {
  ...redResult,
  status: 'GREEN',
  intercept: false,
  matchedRedFlags: [],
  recommendationZh: '',
  llmRequired: true,
};

describe('formatRedInterceptContent', () => {
  it('keeps the intercept as a single block without a RAG separator', () => {
    const content = formatRedInterceptContent(redResult);

    expect(content.startsWith('【紅燈 RED】紅燈 = 緊急，先送醫')).toBe(true);
    expect(content).toContain('立即送急診，並致電動物毒物中心。');
    expect(content).toContain('辨識訊號：誤食毒物、嘔吐');
    expect(content.endsWith(TRIAGE_DISCLAIMER)).toBe(true);
    expect(content).not.toContain('\n---\n');
  });
});

describe('formatTriagePrefix', () => {
  it('puts yellow guidance above the RAG separator', () => {
    const prefix = formatTriagePrefix(yellowResult);

    expect(prefix.startsWith('【黃燈 YELLOW】黃燈 = 需小心，持續觀察')).toBe(
      true,
    );
    expect(prefix).toContain('盡快諮詢獸醫，並持續觀察精神與嘔吐。');
    expect(prefix).toContain('辨識訊號：吃了洋葱/蒜');
    expect(prefix.endsWith('\n---\n')).toBe(true);
    expect(prefix).not.toContain(TRIAGE_DISCLAIMER);
  });

  it('keeps green as a one-line chip prefix', () => {
    const prefix = formatTriagePrefix(greenResult);

    expect(prefix).toBe('【綠燈 GREEN】綠燈 = 暫無緊急信號\n---\n');
  });
});

describe('parseTriageMessage', () => {
  it('round-trips a yellow prefix plus RAG body', () => {
    const content = `${formatTriagePrefix(yellowResult)}散步後可以先停食觀察。`;
    const parsed = parseTriageMessage(content);

    expect(parsed?.tone).toBe('yellow');
    expect(parsed?.badge).toBe('黃燈 YELLOW');
    expect(parsed?.detail).toContain('吃了洋葱/蒜');
    expect(parsed?.body).toBe('散步後可以先停食觀察。');
  });

  it('treats a red intercept as banner plus detail, no RAG body', () => {
    const parsed = parseTriageMessage(formatRedInterceptContent(redResult));

    expect(parsed?.tone).toBe('red');
    expect(parsed?.body).toBe('');
    expect(parsed?.detail).toContain('已出現危急信號');
    expect(parsed?.detail).toContain(TRIAGE_DISCLAIMER);
  });

  it('returns null for ordinary assistant text', () => {
    expect(parseTriageMessage('最近活動量下降可以先回顧睡眠。')).toBeNull();
  });
});
