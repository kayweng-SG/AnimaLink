/** 使用者勾選的分享範圍（細粒度隱私） */
export type ShareScope = {
  includePetProfile: boolean;
  includeAssessment: boolean;
  includeBehaviorSummary: boolean;
  includeExternalEvents: boolean;
  includeBenchmark: boolean;
  includeAlerts: boolean;
  includeOwnerInfo: boolean;
  dateRangeStart: string;
  dateRangeEnd: string;
};

/** 勾選項 UI 標籤（ExportReportCard / ShareReportCard 共用） */
export const SHARE_SCOPE_TOGGLES = [
  ['includePetProfile', '寵物基本資料'],
  ['includeAssessment', '測驗摘要（PET-MBTI）'],
  ['includeBehaviorSummary', '行為紀錄摘要（含每日曲線）'],
  ['includeExternalEvents', '外部事件標註'],
  ['includeBenchmark', '常模對比（同齡／體重帶）'],
  ['includeAlerts', '異常預警紀錄（含就醫指引）'],
  ['includeOwnerInfo', '飼主暱稱（不含 email）'],
] as const satisfies readonly (readonly [keyof ShareScope, string])[];

export type ShareSnapshotPet = {
  name: string;
  breedLabel: string | null;
  lifeStage: string;
  species: string;
  birthDate: string | null;
  currentWeightKg: number | null;
};

export type ShareSnapshotAssessmentDimension = {
  key: string;
  label: string;
  score: number;
};

export type ShareSnapshotAssessment = {
  mbtiType: string | null;
  framework: string;
  completedAt: string | null;
  vitalityIndex: number | null;
  anxietyScore: number | null;
  dimensions: ShareSnapshotAssessmentDimension[];
  summaryText: string;
};

export type ShareSnapshotBehaviorCategory = {
  subCategory: string;
  label: string;
  recordCount: number;
  avgRating: number | null;
};

export type ShareSnapshotDailyPoint = {
  date: string;
  activityLevel: number | null;
  emotionLevel: number | null;
};

export type ShareSnapshotBehavior = {
  dateRangeStart: string;
  dateRangeEnd: string;
  avgActivityLevel: number | null;
  avgEmotionLevel: number | null;
  checkInDays: number;
  categories: ShareSnapshotBehaviorCategory[];
  activityBaseline: number | null;
  emotionBaseline: number | null;
  dailySeries: ShareSnapshotDailyPoint[];
  summaryText: string;
};

export type ShareSnapshotAlert = {
  metricKey: string;
  severity: string;
  guidanceTitle: string | null;
  guidanceBody: string | null;
  triggeredAt: string;
  deltaPercent: number | null;
  baselineValue: number | null;
  currentValue: number | null;
};

export type ShareSnapshotExternalEvent = {
  eventDate: string;
  eventType: string;
  eventTypeLabel: string;
  note: string | null;
};

export type ShareSnapshotBenchmarkMetric = {
  metricKey: string;
  metricLabel: string;
  petValue: number | null;
  normP50: number;
  normP25: number | null;
  normP75: number | null;
  deltaFromNorm: number | null;
  matchedWeightBand: string;
  reassurance: string;
};

export type ShareSnapshotBenchmark = {
  lifeStage: string;
  weightBand: string | null;
  weightBandLabel: string | null;
  metrics: ShareSnapshotBenchmarkMetric[];
  summaryText: string;
};

export type ShareSnapshotOwner = {
  displayName: string;
};

export type ShareSnapshotStatusParagraph = {
  label: string;
  text: string;
};

export type ShareSnapshotStatus = {
  headline: string;
  /** 扁平文字（TSV／舊版相容） */
  description: string;
  /** 分段摘要（報告／分享頁優先使用） */
  paragraphs: ShareSnapshotStatusParagraph[];
  tags: string[];
};

export type ShareSnapshotPayload = {
  version: 2 | 3;
  generatedAt: string;
  pet: ShareSnapshotPet | null;
  assessment: ShareSnapshotAssessment | null;
  behaviorSummary: ShareSnapshotBehavior | null;
  statusDescription: ShareSnapshotStatus | null;
  externalEvents?: ShareSnapshotExternalEvent[] | null;
  benchmark?: ShareSnapshotBenchmark | null;
  alerts: ShareSnapshotAlert[] | null;
  owner: ShareSnapshotOwner | null;
};

export type CreateShareLinkResult = {
  shareToken: string;
  expiresAt: string;
  shareUrl: string;
};

export const DEFAULT_SHARE_SCOPE: ShareScope = {
  includePetProfile: true,
  includeAssessment: true,
  includeBehaviorSummary: true,
  includeExternalEvents: true,
  includeBenchmark: true,
  includeAlerts: true,
  includeOwnerInfo: false,
  dateRangeStart: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10),
  dateRangeEnd: new Date().toISOString().slice(0, 10),
};
