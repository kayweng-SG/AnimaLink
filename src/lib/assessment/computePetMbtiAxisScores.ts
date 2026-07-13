import type { CBarqDimensionScores } from '@/lib/cBarqScoring';
import type { PetMbtiAxisKey } from '@/data/petMbtiMatrix';

export type PetMbtiAxisScores = Record<PetMbtiAxisKey, number>;

export type PetMbtiLetters = {
  ei: 'E' | 'I';
  sn: 'S' | 'N';
  tf: 'T' | 'F';
  jp: 'J' | 'P';
};

const AXIS_MIDPOINT = 6;
const SCORE_MIN = 1;
const SCORE_MAX = 10;

function clampScore(value: number): number {
  return Math.min(SCORE_MAX, Math.max(SCORE_MIN, Math.round(value)));
}

function invert(score: number): number {
  return clampScore(SCORE_MAX + SCORE_MIN - score);
}

function avg(...values: number[]): number {
  if (values.length === 0) return 5;
  return clampScore(values.reduce((sum, v) => sum + v, 0) / values.length);
}

/**
 * 由 C-BARQ 14 子量表計算 PET-MBTI 四軸分數（1–10，傳統規則，禁止 LLM）。
 * 分數越高代表該軸「正向極性」：E / S / F / J。
 */
export function computePetMbtiAxisScores(
  dimensions: CBarqDimensionScores,
): PetMbtiAxisScores {
  const EI = avg(
    dimensions.energy_level,
    dimensions.excitability,
    invert(dimensions.stranger_directed_aggression),
    invert(dimensions.stranger_directed_fear),
  );

  const SN = avg(
    dimensions.trainability,
    invert(dimensions.chasing),
  );

  const TF = avg(
    dimensions.separation_related_problems,
    dimensions.attachment_attention_seeking,
  );

  const JP = avg(
    dimensions.stranger_directed_aggression,
    dimensions.dog_directed_aggression,
    dimensions.dog_rivalry,
    dimensions.nonsocial_fear,
    dimensions.separation_related_problems,
  );

  return { EI, SN, TF, JP };
}

export function derivePetMbtiLetters(
  axisScores: PetMbtiAxisScores,
  midpoint = AXIS_MIDPOINT,
): PetMbtiLetters {
  return {
    ei: axisScores.EI >= midpoint ? 'E' : 'I',
    sn: axisScores.SN >= midpoint ? 'S' : 'N',
    tf: axisScores.TF >= midpoint ? 'F' : 'T',
    jp: axisScores.JP >= midpoint ? 'J' : 'P',
  };
}

export function lettersToMbtiType(letters: PetMbtiLetters): string {
  return `${letters.ei}${letters.sn}${letters.tf}${letters.jp}`;
}
