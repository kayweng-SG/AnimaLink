import type { CBarqDimensionKey } from '@/data/cBarqDimensions';
import {
  applyAnswerToAccumulator,
  type DimensionAccumulator,
} from '@/lib/cBarqScoring';

/** 單一情境選項對各子量表的 Likert 0–4 信號（僅後端計分，不顯示給用戶） */
export type ScenarioDimensionSignals = Partial<
  Record<CBarqDimensionKey, number>
>;

/**
 * 將情境選項的信號累加至多個 C-BARQ 子量表。
 */
export function applyScenarioOptionToAccumulator(
  accumulator: DimensionAccumulator,
  signals: ScenarioDimensionSignals,
  weight = 1,
): DimensionAccumulator {
  let next = accumulator;
  for (const [dimension, value] of Object.entries(signals)) {
    if (value == null) continue;
    next = applyAnswerToAccumulator(
      next,
      dimension as CBarqDimensionKey,
      value,
      weight,
    );
  }
  return next;
}
