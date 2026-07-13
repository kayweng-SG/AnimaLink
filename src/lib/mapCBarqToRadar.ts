import type { CBarqDimensionScores } from '@/lib/cBarqScoring';
import {
  C_BARQ_DIMENSION_LABEL_ZH,
  type CBarqDimensionKey,
} from '@/data/cBarqDimensions';

export type RadarDimensions = {
  sociability: number;
  trainability: number;
  energy: number;
  alertness: number;
  anxiety: number;
};

export const RADAR_LABELS: (keyof RadarDimensions)[] = [
  'sociability',
  'trainability',
  'energy',
  'alertness',
  'anxiety',
];

export const RADAR_LABEL_ZH: Record<keyof RadarDimensions, string> = {
  sociability: '親人度',
  trainability: '服從性',
  energy: '活動量',
  alertness: '警惕性',
  anxiety: '焦慮度',
};

function clampScore(value: number): number {
  return Math.min(10, Math.max(1, Math.round(value)));
}

function invert(score: number): number {
  return clampScore(11 - score);
}

function avg(...values: number[]): number {
  if (values.length === 0) return 5;
  return clampScore(values.reduce((s, v) => s + v, 0) / values.length);
}

/**
 * C-BARQ 14 子量表 → PRD 五軸雷達（傳統規則映射，可單元測試）。
 */
export function mapCBarqToRadarDimensions(
  dimensions: CBarqDimensionScores,
): RadarDimensions {
  const sociability = avg(
    invert(dimensions.stranger_directed_aggression),
    invert(dimensions.stranger_directed_fear),
    dimensions.attachment_attention_seeking,
  );

  const trainability = avg(
    invert(dimensions.owner_directed_aggression),
    invert(dimensions.dog_rivalry),
    dimensions.trainability,
  );

  const energy = avg(dimensions.energy_level, dimensions.excitability);

  const alertness = avg(
    dimensions.dog_fear,
    dimensions.nonsocial_fear,
    dimensions.touch_sensitivity,
    dimensions.stranger_directed_aggression,
  );

  const anxiety = avg(
    dimensions.separation_related_problems,
    dimensions.stranger_directed_fear,
    dimensions.nonsocial_fear,
    dimensions.dog_fear,
  );

  return { sociability, trainability, energy, alertness, anxiety };
}

export function computeVitalityIndex(radar: RadarDimensions): number {
  return clampScore(
    (radar.sociability + radar.trainability + radar.energy) / 3,
  );
}

export function radarToChartValues(radar: RadarDimensions): number[] {
  return RADAR_LABELS.map((key) => radar[key]);
}

export function radarToChartLabels(): string[] {
  return RADAR_LABELS.map((key) => RADAR_LABEL_ZH[key]);
}

export type CBarqSeverityBand = 'low' | 'moderate' | 'elevated';

/** 1–10 分對應 C-BARQ 嚴重度帶（供報告敘述） */
export function classifyCBarqScore(score: number): CBarqSeverityBand {
  if (score <= 3) return 'low';
  if (score <= 6) return 'moderate';
  return 'elevated';
}

export const C_BARQ_SEVERITY_BAND_ZH: Record<CBarqSeverityBand, string> = {
  low: '偏低（常模友善）',
  moderate: '中等',
  elevated: '偏高（建議觀察或諮詢）',
};

const RADAR_DIMENSION_STATUS_ZH: Record<
  keyof RadarDimensions,
  Record<CBarqSeverityBand, string>
> = {
  sociability: {
    low: '較疏離，需漸進建立信任',
    moderate: '親人程度適中',
    elevated: '熱情親人、善於社交',
  },
  trainability: {
    low: '學習意願較低，需耐心引導',
    moderate: '服從性中等，可穩定訓練',
    elevated: '學習快、配合度高',
  },
  energy: {
    low: '活動需求偏低，偏好靜態陪伴',
    moderate: '活動量適中',
    elevated: '精力充沛，需充足運動',
  },
  alertness: {
    low: '對環境刺激反應平緩',
    moderate: '警惕性適中',
    elevated: '對環境高度敏感、易警戒',
  },
  anxiety: {
    low: '情緒穩定、適應力佳',
    moderate: '偶有緊張，需安全感',
    elevated: '焦慮傾向偏高，建議觀察',
  },
};

/** 五軸雷達分數（1–10）對應飼主可讀狀態描述 */
export function describeRadarDimension(
  key: keyof RadarDimensions,
  score: number,
): string {
  const labels = RADAR_DIMENSION_STATUS_ZH[key];
  if (!labels) return C_BARQ_SEVERITY_BAND_ZH[classifyCBarqScore(score)];
  return labels[classifyCBarqScore(score)];
}

export function formatDimensionLabel(key: string): string {
  return C_BARQ_DIMENSION_LABEL_ZH[key as CBarqDimensionKey] ?? key;
}
