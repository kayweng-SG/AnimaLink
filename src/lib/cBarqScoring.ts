import {
  C_BARQ_DB_COLUMN,
  C_BARQ_SCORING_QUESTIONS,
  type CBarqDimensionKey,
} from '@/data/cBarqQuestions';

/** 累加器上限，避免異常累加導致溢位 */
const MAX_ACCUMULATOR = 9_999;
const LIKERT_MAX = 4;
const SCORE_MIN = 1;
const SCORE_MAX = 10;

export type DimensionAccumulator = Record<
  CBarqDimensionKey,
  { weightedSum: number; weightTotal: number }
>;

export type CBarqDimensionScores = Record<CBarqDimensionKey, number>;

export type CBarqAssessmentResultPayload = {
  framework: 'C-BARQ';
  computed_at: string;
  dimensions: CBarqDimensionScores;
  /** 資料庫欄位對照（snake_case 縮寫 → 1–10 分） */
  db_columns: Record<string, number>;
  raw: DimensionAccumulator;
};

export function createEmptyAccumulator(): DimensionAccumulator {
  return {
    stranger_directed_aggression: { weightedSum: 0, weightTotal: 0 },
    owner_directed_aggression: { weightedSum: 0, weightTotal: 0 },
    dog_directed_aggression: { weightedSum: 0, weightTotal: 0 },
    dog_fear: { weightedSum: 0, weightTotal: 0 },
    separation_related_problems: { weightedSum: 0, weightTotal: 0 },
    excitability: { weightedSum: 0, weightTotal: 0 },
    attachment_attention_seeking: { weightedSum: 0, weightTotal: 0 },
  };
}

function safeAdd(base: number, delta: number): number {
  if (!Number.isFinite(base) || !Number.isFinite(delta)) return base;
  const next = base + delta;
  if (next > MAX_ACCUMULATOR) return MAX_ACCUMULATOR;
  if (next < 0) return 0;
  return next;
}

function clampLikert(value: number): number {
  const rounded = Math.round(value);
  return Math.min(LIKERT_MAX, Math.max(0, rounded));
}

function clampScore(value: number): number {
  const rounded = Math.round(value);
  return Math.min(SCORE_MAX, Math.max(SCORE_MIN, rounded));
}

/**
 * 將單題回答累加至對應維度（純整數加權，無浮點累積誤差放大）。
 */
export function applyAnswerToAccumulator(
  accumulator: DimensionAccumulator,
  dimension: CBarqDimensionKey,
  optionValue: number,
  weight: number,
): DimensionAccumulator {
  const w = Math.max(1, Math.round(weight));
  const v = clampLikert(optionValue);
  const current = accumulator[dimension];

  return {
    ...accumulator,
    [dimension]: {
      weightedSum: safeAdd(current.weightedSum, v * w),
      weightTotal: safeAdd(current.weightTotal, w),
    },
  };
}

/**
 * 將加權平均 Likert (0–4) 線性映射為 1–10 整數分數。
 */
export function scaleDimensionScore(weightedSum: number, weightTotal: number): number {
  if (weightTotal <= 0) return SCORE_MIN;
  const numerator = weightedSum * 9;
  const denominator = weightTotal * LIKERT_MAX;
  if (denominator <= 0) return SCORE_MIN;
  const scaled = Math.round(numerator / denominator) + SCORE_MIN;
  return clampScore(scaled);
}

export function finalizeCBarqScores(
  accumulator: DimensionAccumulator,
): CBarqAssessmentResultPayload {
  const dimensions = {} as CBarqDimensionScores;
  const db_columns: Record<string, number> = {};

  (Object.keys(accumulator) as CBarqDimensionKey[]).forEach((key) => {
    const { weightedSum, weightTotal } = accumulator[key];
    const score = scaleDimensionScore(weightedSum, weightTotal);
    dimensions[key] = score;
    db_columns[C_BARQ_DB_COLUMN[key]] = score;
  });

  return {
    framework: 'C-BARQ',
    computed_at: new Date().toISOString(),
    dimensions,
    db_columns,
    raw: accumulator,
  };
}

export function getScoringQuestionCount(): number {
  return C_BARQ_SCORING_QUESTIONS.length;
}
