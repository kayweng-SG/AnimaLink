import {
  C_BARQ_QUESTIONS,
  formatScenarioAnswerLabel,
  type CBarqOption,
  type CBarqQuestion,
} from '@/data/cBarqQuestions';
import { applyScenarioOptionToAccumulator } from '@/lib/assessment/applyScenarioSignals';
import {
  applyAnswerToAccumulator,
  createEmptyAccumulator,
  type DimensionAccumulator,
} from '@/lib/cBarqScoring';
import type { AssessmentAnswerInput } from '@/lib/saveAssessmentScores';

export type StepAnswer = {
  option: CBarqOption;
  response: AssessmentAnswerInput;
};

export type AssessmentChatMessage = {
  sender: 'ai' | 'user';
  text: string;
  options?: CBarqOption[] | null;
};

export function applyQuestionOption(
  accumulator: DimensionAccumulator,
  question: CBarqQuestion,
  option: CBarqOption,
): DimensionAccumulator {
  if (question.isIntro) return accumulator;
  if (option.signals) {
    return applyScenarioOptionToAccumulator(accumulator, option.signals);
  }
  if (question.dimension) {
    return applyAnswerToAccumulator(
      accumulator,
      question.dimension,
      option.value,
      question.weight ?? 1,
      question.reverseScore,
    );
  }
  return accumulator;
}

export function accumulateFromHistory(
  history: Map<number, StepAnswer>,
): {
  accumulator: DimensionAccumulator;
  responses: AssessmentAnswerInput[];
} {
  let accumulator = createEmptyAccumulator();
  const responses: AssessmentAnswerInput[] = [];
  const sortedSteps = Array.from(history.keys()).sort((a, b) => a - b);

  for (const step of sortedSteps) {
    const entry = history.get(step);
    if (!entry) continue;
    const question = C_BARQ_QUESTIONS[step];
    if (question.isIntro) continue;
    accumulator = applyQuestionOption(accumulator, question, entry.option);
    responses.push(entry.response);
  }

  return { accumulator, responses };
}

/** 重建至 targetStep 之前的對話（不含 targetStep 題目，由 UI 再掛載） */
export function rebuildMessagesToStep(
  history: Map<number, StepAnswer>,
  targetStep: number,
): AssessmentChatMessage[] {
  const messages: AssessmentChatMessage[] = [];

  for (let step = 0; step < targetStep; step++) {
    const question = C_BARQ_QUESTIONS[step];
    const entry = history.get(step);

    messages.push({
      sender: 'ai',
      text: question.text,
      options: null,
    });

    if (entry) {
      messages.push({
        sender: 'user',
        text: question.isIntro
          ? entry.option.label
          : formatScenarioAnswerLabel(entry.option),
      });
    }
  }

  return messages;
}

export function countScoringAnswers(history: Map<number, StepAnswer>): number {
  return Array.from(history.keys()).filter((step) => step >= 1).length;
}
