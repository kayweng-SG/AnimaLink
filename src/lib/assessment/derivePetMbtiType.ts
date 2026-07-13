import type { PetMbtiTypeCode } from '@/data/petMbtiMatrix';
import { getPetMbtiProfile } from '@/data/petMbtiMatrix';
import type { CBarqDimensionScores } from '@/lib/cBarqScoring';
import {
  computePetMbtiAxisScores,
  derivePetMbtiLetters,
  lettersToMbtiType,
  type PetMbtiAxisScores,
  type PetMbtiLetters,
} from '@/lib/assessment/computePetMbtiAxisScores';
import type { RadarDimensions } from '@/lib/mapCBarqToRadar';

export type PetMbtiDerivationResult = {
  mbtiType: PetMbtiTypeCode;
  axisScores: PetMbtiAxisScores;
  letters: PetMbtiLetters;
};

export type PetMbtiDimensionScores = {
  derived_framework: 'C-BARQ';
  mbti_type: PetMbtiTypeCode;
  axis_scores: PetMbtiAxisScores;
  letters: PetMbtiLetters;
  radar: RadarDimensions;
};

/**
 * 由 C-BARQ 14 子量表推導標準 16 型 PET-MBTI（E/I · S/N · T/F · J/P）。
 * 字母語意鎖定於「寵物」特質，不涉及飼主性格評價。
 */
export function derivePetMbtiFromCBarq(
  dimensions: CBarqDimensionScores,
): PetMbtiDerivationResult {
  const axisScores = computePetMbtiAxisScores(dimensions);
  const letters = derivePetMbtiLetters(axisScores);
  const mbtiType = lettersToMbtiType(letters) as PetMbtiTypeCode;

  return { mbtiType, axisScores, letters };
}

/** @deprecated 請改用 derivePetMbtiFromCBarq；保留雷達輸入僅供舊測試相容 */
export function derivePetMbtiType(radar: RadarDimensions): string {
  const axisScores: PetMbtiAxisScores = {
    EI: radar.sociability,
    SN: radar.trainability,
    TF: radar.anxiety,
    JP: radar.alertness,
  };
  return lettersToMbtiType(derivePetMbtiLetters(axisScores));
}

export function toPetMbtiDimensionScores(
  derivation: PetMbtiDerivationResult,
  radar: RadarDimensions,
): PetMbtiDimensionScores {
  return {
    derived_framework: 'C-BARQ',
    mbti_type: derivation.mbtiType,
    axis_scores: derivation.axisScores,
    letters: derivation.letters,
    radar,
  };
}

export function getPetMbtiDisplayProfile(mbtiType: string) {
  return getPetMbtiProfile(mbtiType);
}
