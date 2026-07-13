export type RagCitation = {
  source: 'first_party' | 'knowledge_document' | 'external_corpus';
  title: string;
  excerpt: string;
  locale: string;
};

export type PetRagContext = {
  petName: string;
  lifeStage: string;
  mbtiType: string | null;
  todayPhysioScore: number | null;
  todayEmotionScore: number | null;
  activityBaseline: number | null;
  emotionBaseline: number | null;
  openAlertCount: number;
  recentAlertTitles: string[];
  streakDays: number;
};

export type RagReply = {
  content: string;
  citations: RagCitation[];
  locale: string;
};

export const VET_DISCLAIMER_ZH =
  '本回覆僅供寵物行為與健康資訊參考，不能取代獸醫診斷或處方。若寵物出現急性症狀，請立即就醫。';

export const RAG_DEFENSIVE_BOUNDARY =
  "The output assessment type is purely designated for describing the animal's inherent behavioral traits and MUST NOT be used to infer, judge, or criticize the owner's personality or parenting style.";
