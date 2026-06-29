import type { CBarqDimensionScores } from '@/lib/cBarqScoring';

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

/** C-BARQ 7 維 → PRD 五軸雷達（純整數運算） */
export function mapCBarqToRadarDimensions(
  dimensions: CBarqDimensionScores,
): RadarDimensions {
  const invert = (score: number) => 11 - score;

  const sociability = clampScore(
    (invert(dimensions.stranger_directed_aggression) +
      dimensions.attachment_attention_seeking) /
      2,
  );
  const trainability = clampScore(invert(dimensions.owner_directed_aggression));
  const energy = clampScore(dimensions.excitability);
  const alertness = clampScore(
    (dimensions.dog_fear + dimensions.stranger_directed_aggression) / 2,
  );
  const anxiety = clampScore(
    (dimensions.separation_related_problems + dimensions.dog_fear) / 2,
  );

  return { sociability, trainability, energy, alertness, anxiety };
}

/** 活力綜合指數：親人度 + 服從性 + 活動量 均值 */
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
