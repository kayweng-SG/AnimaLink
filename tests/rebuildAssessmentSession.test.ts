import { describe, expect, it } from 'vitest';
import { C_BARQ_SCORING_QUESTIONS } from '@/data/cBarqQuestions';
import {
  accumulateFromHistory,
  rebuildMessagesToStep,
  type StepAnswer,
} from '@/lib/assessment/rebuildAssessmentSession';

describe('rebuildAssessmentSession', () => {
  it('從作答紀錄重建累加器與 responses', () => {
    const q1 = C_BARQ_SCORING_QUESTIONS[0];
    const option = q1.options.find((o) => o.key === 'B')!;
    const history = new Map<number, StepAnswer>([
      [
        1,
        {
          option,
          response: {
            questionId: q1.id,
            questionFramework: 'C-BARQ',
            responseValue: option.value,
          },
        },
      ],
    ]);

    const { accumulator, responses } = accumulateFromHistory(history);
    expect(responses).toHaveLength(1);
    expect(accumulator.stranger_directed_aggression.weightTotal).toBeGreaterThan(0);
  });

  it('回退時重建對話不含當前題', () => {
    const history = new Map<number, StepAnswer>();
    const messages = rebuildMessagesToStep(history, 1);
    expect(messages).toHaveLength(1);
    expect(messages[0].sender).toBe('ai');
  });
});
