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
  version: 2;
  computed_at: string;
  /** 子量表得分：Likert 0–4 均值映射至 1–10 */
  dimensions: CBarqDimensionScores;
  /** 寫入 assessment_record 的 legacy 七欄 */
  db_columns: Record<string, number>;
  raw: DimensionAccumulator;
  scoring_question_count: number;
};

const ALL_DIMENSION_KEYS = [
  'stranger_directed_aggression',
  'owner_directed_aggression',
  'dog_directed_aggression',
  'dog_rivalry',
  'stranger_directed_fear',
  'nonsocial_fear',
  'dog_fear',
  'separation_related_problems',
  'attachment_attention_seeking',
  'trainability',
  'chasing',
  'excitability',
  'touch_sensitivity',
  'energy_level',
] as const satisfies readonly CBarqDimensionKey[];

export function createEmptyAccumulator(): DimensionAccumulator {
  return Object.fromEntries(
    ALL_DIMENSION_KEYS.map((key) => [
      key,
      { weightedSum: 0, weightTotal: 0 },
    ]),
  ) as DimensionAccumulator;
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
 * 將單題回答累加至對應子量表（C-BARQ 標準：子量表內項目取加權平均）。
 */
export function applyAnswerToAccumulator(
  accumulator: DimensionAccumulator,
  dimension: CBarqDimensionKey,
  optionValue: number,
  weight: number,
  reverseScore = false,
): DimensionAccumulator {
  const w = Math.max(1, Math.round(weight));
  let v = clampLikert(optionValue);
  if (reverseScore) v = LIKERT_MAX - v;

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
 * Likert 均值 (0–4) 線性映射為 1–10（對齊 C-BARQ 報告慣例展示）。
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

  for (const key of ALL_DIMENSION_KEYS) {
    const { weightedSum, weightTotal } = accumulator[key];
    const score = scaleDimensionScore(weightedSum, weightTotal);
    dimensions[key] = score;

    const col = C_BARQ_DB_COLUMN[key];
    if (col) db_columns[col] = score;
  }

  return {
    framework: 'C-BARQ',
    version: 2,
    computed_at: new Date().toISOString(),
    dimensions,
    db_columns,
    raw: accumulator,
    scoring_question_count: C_BARQ_SCORING_QUESTIONS.length,
  };
}

export function getScoringQuestionCount(): number {
  return C_BARQ_SCORING_QUESTIONS.length;
}

const NEUTRAL_SCORE = 5;

/** 補齊 legacy 七維紀錄至 14 子量表（缺項以常模中位 5 代入）。 */
export function normalizeCBarqDimensions(
  partial: Partial<CBarqDimensionScores>,
): CBarqDimensionScores {
  return Object.fromEntries(
    ALL_DIMENSION_KEYS.map((key) => [key, partial[key] ?? NEUTRAL_SCORE]),
  ) as CBarqDimensionScores;
}
