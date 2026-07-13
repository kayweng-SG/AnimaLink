import { C_BARQ_QUESTIONS } from '@/data/cBarqQuestions';
import {
  rebuildMessagesToStep,
  type StepAnswer,
} from '@/lib/assessment/rebuildAssessmentSession';
import type { AssessmentAnswerInput } from '@/lib/saveAssessmentScores';
import type { AssessmentResponseRow } from '@/types/database';

export type RestoredAssessmentSession = {
  history: Map<number, StepAnswer>;
  currentStep: number;
  messages: ReturnType<typeof rebuildMessagesToStep>;
};

/**
 * 由資料庫作答紀錄還原問卷狀態（傳統映射，禁止 LLM）。
 */
export function restoreAssessmentFromResponses(
  responses: AssessmentResponseRow[],
): RestoredAssessmentSession {
  const history = new Map<number, StepAnswer>();

  for (const row of responses) {
    const step = C_BARQ_QUESTIONS.findIndex((q) => q.id === row.question_id);
    if (step < 0) continue;

    const question = C_BARQ_QUESTIONS[step];
    const option = question.options.find((o) => o.value === row.response_value);
    if (!option) continue;

    const response: AssessmentAnswerInput = {
      questionId: row.question_id,
      questionFramework: row.question_framework,
      responseValue: row.response_value,
    };

    history.set(step, { option, response });
  }

  let currentStep = 0;
  for (let step = 0; step < C_BARQ_QUESTIONS.length; step++) {
    if (!history.has(step)) {
      currentStep = step;
      break;
    }
    if (step === C_BARQ_QUESTIONS.length - 1) {
      currentStep = C_BARQ_QUESTIONS.length;
    }
  }

  return {
    history,
    currentStep,
    messages: rebuildMessagesToStep(history, currentStep),
  };
}
