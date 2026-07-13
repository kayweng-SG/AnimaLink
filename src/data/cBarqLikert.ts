import type { CBarqOption } from '@/data/cBarqQuestions';

/**
 * C-BARQ 標準 0–4 Likert 量表（純數字，無語意錨點標籤）。
 * 題幹已描述行為情境，由飼主依程度自行對應數值。
 */
export const C_BARQ_LIKERT_OPTIONS: CBarqOption[] = [
  { label: '0', value: 0 },
  { label: '1', value: 1 },
  { label: '2', value: 2 },
  { label: '3', value: 3 },
  { label: '4', value: 4 },
];

/** @deprecated 請改用 C_BARQ_LIKERT_OPTIONS */
export const C_BARQ_SEVERITY_OPTIONS = C_BARQ_LIKERT_OPTIONS;

/** @deprecated 請改用 C_BARQ_LIKERT_OPTIONS */
export const C_BARQ_FREQUENCY_OPTIONS = C_BARQ_LIKERT_OPTIONS;

/** @deprecated 請改用 C_BARQ_LIKERT_OPTIONS */
export const C_BARQ_TRAINABILITY_POSITIVE_OPTIONS = C_BARQ_LIKERT_OPTIONS;

/** @deprecated 請改用 C_BARQ_LIKERT_OPTIONS */
export const C_BARQ_TRAINABILITY_NEGATIVE_OPTIONS = C_BARQ_LIKERT_OPTIONS;

export const C_BARQ_LIKERT_MIN = 0;
export const C_BARQ_LIKERT_MAX = 4;

export function isNumericLikertOptions(options: CBarqOption[]): boolean {
  return (
    options.length === C_BARQ_LIKERT_OPTIONS.length &&
    options.every((opt, index) => opt.value === index && /^\d$/.test(opt.label))
  );
}
