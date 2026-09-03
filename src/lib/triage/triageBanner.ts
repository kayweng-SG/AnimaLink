import type { RedLightResult, TriageStatus } from '@shared/redLight/types';

export const TRIAGE_DISCLAIMER =
  '不能替代執業獸醫診斷與治療。緊急情況請立即送醫。';

export type TriageTone = 'red' | 'yellow' | 'green';

export type TriageScreenCopy = {
  tone: TriageTone;
  badge: string;
  title: string;
  body: string;
};

export type ParsedTriageMessage = {
  tone: TriageTone;
  badge: string;
  title: string;
  detail: string;
  body: string;
};

const STATUS_COPY: Record<TriageStatus, TriageScreenCopy> = {
  RED: {
    tone: 'red',
    badge: '紅燈 RED',
    title: '紅燈 = 緊急，先送醫',
    body: '已出現危急信號。請立即送獸醫急診；系統已跳過一般 AI 諮詢。',
  },
  YELLOW: {
    tone: 'yellow',
    badge: '黃燈 YELLOW',
    title: '黃燈 = 需小心，持續觀察',
    body: '有風險但尚未立即攔截。按建議處理；惡化則升級紅燈送醫。',
  },
  GREEN: {
    tone: 'green',
    badge: '綠燈 GREEN',
    title: '綠燈 = 暫無緊急信號',
    body: '依目前描述未見紅燈觸發。不代表保證沒事；有變化請重評。',
  },
};

const HEADLINE_RE = /^【(紅燈 RED|黃燈 YELLOW|綠燈 GREEN)】(.*)$/;
const BLOCK_SEPARATOR = '\n---\n';

export function getTriageScreenCopy(status: TriageStatus): TriageScreenCopy {
  return STATUS_COPY[status];
}

function headline(copy: TriageScreenCopy): string {
  return `【${copy.badge}】${copy.title}`;
}

function appendSignalsAndDisclaimer(
  parts: string[],
  result: RedLightResult,
  includeDisclaimer: boolean,
): void {
  const recommendation = result.recommendationZh?.trim();
  if (recommendation) {
    parts.push('', recommendation);
  }
  if (result.matchedRedFlags.length > 0) {
    parts.push('', `辨識訊號：${result.matchedRedFlags.join('、')}`);
  }
  if (includeDisclaimer) {
    parts.push('', TRIAGE_DISCLAIMER);
  }
}

/** RED 攔截全文：沒有 RAG 後段。 */
export function formatRedInterceptContent(result: RedLightResult): string {
  const copy = STATUS_COPY.RED;
  const parts = [headline(copy), '', copy.body];
  appendSignalsAndDisclaimer(parts, result, true);
  return parts.join('\n');
}

/**
 * YELLOW / GREEN 前綴，後接 RAG。以 `---` 分隔，讓歷史重開時仍能拆出燈號。
 * GREEN 只留一行標題，避免一般閒聊被大卡片壓過。
 */
export function formatTriagePrefix(result: RedLightResult): string {
  const copy = STATUS_COPY[result.status];
  if (result.status === 'GREEN') {
    return `${headline(copy)}${BLOCK_SEPARATOR}`;
  }

  const parts = [headline(copy), '', copy.body];
  appendSignalsAndDisclaimer(parts, result, false);
  return `${parts.join('\n')}${BLOCK_SEPARATOR}`;
}

export function parseTriageMessage(content: string): ParsedTriageMessage | null {
  const trimmed = content.replace(/^\uFEFF/, '');
  const firstNl = trimmed.indexOf('\n');
  const firstLine = firstNl === -1 ? trimmed : trimmed.slice(0, firstNl);
  const match = HEADLINE_RE.exec(firstLine);
  if (!match) return null;

  const badge = match[1];
  const title = match[2].trim();
  const tone: TriageTone =
    badge.startsWith('紅燈') ? 'red' : badge.startsWith('黃燈') ? 'yellow' : 'green';

  const rest = firstNl === -1 ? '' : trimmed.slice(firstNl + 1);
  const separatorAt = rest.indexOf(BLOCK_SEPARATOR);
  if (separatorAt === -1) {
    return { tone, badge, title, detail: rest.replace(/^\n/, ''), body: '' };
  }

  return {
    tone,
    badge,
    title,
    detail: rest.slice(0, separatorAt).replace(/^\n/, ''),
    body: rest.slice(separatorAt + BLOCK_SEPARATOR.length),
  };
}
