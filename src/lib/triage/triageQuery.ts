/**
 * Lab triage client for AnimaLink (from Anima-RAG-Lab examples/app_clients).
 * Configure with VITE_ANIMA_TRIAGE_URL. Prefer no API key in the browser;
 * use open/demo mode or a future Edge proxy for production.
 */

export type TriageQueryRequest = {
  question: string;
  species?: 'dog' | 'cat' | 'unknown' | string;
  size?: 'small' | 'large' | string;
  heart_rate_bpm?: number | null;
  crt_seconds?: number | null;
  rectal_temp_f?: number | null;
  rectal_temp_c?: number | null;
  top_k?: number;
  client_request_id?: string;
};

export type TriageSource = {
  rank?: number;
  score?: number;
  content?: string;
  content_zh?: string;
  chunk_type_zh?: string;
};

export type TriageQueryResponse = {
  api_version: string;
  request_id: string;
  record_id?: string | null;
  answer: string;
  answer_zh: string;
  answer_en: string;
  recommendation_zh?: string;
  recommendation_en?: string;
  intercepted: boolean;
  red_light_status?: 'RED' | 'YELLOW' | 'GREEN' | string;
  sources: TriageSource[];
  model_used?: string;
  elapsed_ms?: number;
  extracted_symptoms?: string[];
};

export type TriageTone = 'red' | 'yellow' | 'green';

export type TriageScreenModel = {
  tone: TriageTone;
  badge: string;
  explain: { title: string; body: string };
  showEmergencyBanner: boolean;
  showInterceptedHint: boolean;
  showSourcesAsAdvice: boolean;
  answerZh: string;
  recommendationZh?: string;
  symptomChips: string[];
  disclaimer: string;
};

export const TRIAGE_DISCLAIMER =
  '不能替代執業獸醫診斷與治療。緊急情況請立即送醫。';

export class AnimaTriageError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
  ) {
    super(message);
    this.name = 'AnimaTriageError';
  }
}

export function isTriageConfigured(): boolean {
  const url = import.meta.env.VITE_ANIMA_TRIAGE_URL?.trim();
  return Boolean(url);
}

export function mapTriageScreen(
  r: Pick<
    TriageQueryResponse,
    'red_light_status' | 'intercepted' | 'answer_zh' | 'extracted_symptoms'
  > &
    Partial<Pick<TriageQueryResponse, 'recommendation_zh'>>,
): TriageScreenModel {
  const status = (r.red_light_status ?? 'GREEN').toUpperCase();
  const chips = r.extracted_symptoms ?? [];
  if (status === 'RED') {
    return {
      tone: 'red',
      badge: '紅燈 RED',
      explain: {
        title: '紅燈 = 緊急，先送醫',
        body: '已出現危急信號。請立即送獸醫急診；系統已跳過一般 AI 諮詢。',
      },
      showEmergencyBanner: true,
      showInterceptedHint: !!r.intercepted,
      showSourcesAsAdvice: false,
      answerZh: r.answer_zh,
      recommendationZh: r.recommendation_zh,
      symptomChips: chips,
      disclaimer: TRIAGE_DISCLAIMER,
    };
  }
  if (status === 'YELLOW') {
    return {
      tone: 'yellow',
      badge: '黃燈 YELLOW',
      explain: {
        title: '黃燈 = 需小心，持續觀察',
        body: '有風險但尚未立即攔截。按建議處理；惡化則升級紅燈送醫。',
      },
      showEmergencyBanner: false,
      showInterceptedHint: false,
      showSourcesAsAdvice: true,
      answerZh: r.answer_zh,
      recommendationZh: r.recommendation_zh,
      symptomChips: chips,
      disclaimer: TRIAGE_DISCLAIMER,
    };
  }
  return {
    tone: 'green',
    badge: '綠燈 GREEN',
    explain: {
      title: '綠燈 = 暫無緊急信號',
      body: '依目前描述未見紅燈觸發。不代表保證沒事；有變化請重評。',
    },
    showEmergencyBanner: false,
    showInterceptedHint: false,
    showSourcesAsAdvice: true,
    answerZh: r.answer_zh,
    recommendationZh: r.recommendation_zh,
    symptomChips: chips,
    disclaimer: TRIAGE_DISCLAIMER,
  };
}

/** Format assistant bubble for RED intercept (no RAG stream). */
export function formatRedInterceptContent(r: TriageQueryResponse): string {
  const screen = mapTriageScreen(r);
  const parts = [
    `【${screen.badge}】${screen.explain.title}`,
    '',
    r.answer_zh?.trim() || screen.explain.body,
  ];
  if (r.recommendation_zh?.trim()) {
    parts.push('', r.recommendation_zh.trim());
  }
  if (screen.symptomChips.length > 0) {
    parts.push('', `辨識訊號：${screen.symptomChips.join('、')}`);
  }
  parts.push('', screen.disclaimer);
  return parts.join('\n');
}

export async function triageQuery(
  body: TriageQueryRequest,
): Promise<TriageQueryResponse> {
  const baseUrl = import.meta.env.VITE_ANIMA_TRIAGE_URL?.trim()?.replace(/\/$/, '');
  if (!baseUrl) {
    throw new AnimaTriageError('VITE_ANIMA_TRIAGE_URL is not set', 0, 'not_configured');
  }

  const apiKey = import.meta.env.VITE_ANIMA_TRIAGE_API_KEY?.trim();
  const requestId =
    body.client_request_id ??
    (globalThis.crypto?.randomUUID?.() ?? `app-${Date.now()}`);

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Request-Id': requestId,
  };
  if (apiKey) {
    headers['X-API-Key'] = apiKey;
  }

  const res = await fetch(`${baseUrl}/v1/triage/query`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      ...body,
      client_request_id: requestId,
      top_k: body.top_k ?? 5,
    }),
  });

  const data = (await res.json()) as TriageQueryResponse & {
    error?: { code?: string; message?: string };
  };
  if (!res.ok) {
    throw new AnimaTriageError(
      data.error?.message ?? `HTTP ${res.status}`,
      res.status,
      data.error?.code,
    );
  }
  return data;
}
