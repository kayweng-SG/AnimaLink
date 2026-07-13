import {
  C_BARQ_QUESTIONS,
  formatScenarioAnswerLabel,
} from '@/data/cBarqQuestions';
import type { CBarqAssessmentResultPayload } from '@/lib/cBarqScoring';
import { normalizeCBarqDimensions } from '@/lib/cBarqScoring';
import {
  mapCBarqToRadarDimensions,
  type RadarDimensions,
} from '@/lib/mapCBarqToRadar';
import type { AssessmentRecordRow, AssessmentResponseRow } from '@/types/database';
import type {
  AssessmentResponseItem,
  AssessmentSessionSummary,
} from '@/lib/assessment/assessmentHistoryTypes';

export function isCompletedAssessmentRecord(row: AssessmentRecordRow): boolean {
  if (row.pet_mbti_type) return true;
  if (row.assessment_result) return true;
  return row.strangeraggr != null && row.strangeraggr >= 1;
}

export function resolveCBarqPayloadFromRecord(
  row: AssessmentRecordRow,
): CBarqAssessmentResultPayload | null {
  if (row.assessment_result) {
    return {
      ...row.assessment_result,
      dimensions: normalizeCBarqDimensions(row.assessment_result.dimensions),
    };
  }
  if (row.strangeraggr == null) return null;

  return {
    framework: 'C-BARQ',
    version: 2,
    computed_at: row.test_date ?? new Date().toISOString(),
    dimensions: normalizeCBarqDimensions({
      stranger_directed_aggression: row.strangeraggr ?? 1,
      owner_directed_aggression: row.owneraggr ?? 1,
      dog_directed_aggression: row.dogaggr ?? 1,
      dog_fear: row.dogfear ?? 1,
      separation_related_problems: row.sepprobs ?? 1,
      excitability: row.excitability ?? 1,
      attachment_attention_seeking: row.attachatten ?? 1,
    }),
    db_columns: {},
    raw: {} as CBarqAssessmentResultPayload['raw'],
    scoring_question_count: 0,
  };
}

export function resolveRadarFromRecord(
  row: AssessmentRecordRow,
): RadarDimensions | null {
  if (
    row.score_sociability != null &&
    row.score_trainability != null &&
    row.score_energy != null &&
    row.score_alertness != null &&
    row.score_anxiety != null
  ) {
    return {
      sociability: row.score_sociability,
      trainability: row.score_trainability,
      energy: row.score_energy,
      alertness: row.score_alertness,
      anxiety: row.score_anxiety,
    };
  }

  const payload = resolveCBarqPayloadFromRecord(row);
  return payload ? mapCBarqToRadarDimensions(payload.dimensions) : null;
}

export function resolveCompletedAt(
  row: AssessmentRecordRow,
  session?: AssessmentSessionSummary | null,
): string {
  return (
    session?.completed_at ??
    row.test_date ??
    row.create_date ??
    new Date().toISOString()
  );
}

export function resolveResponseLabel(
  questionId: string,
  responseValue: number,
): string {
  const question = C_BARQ_QUESTIONS.find((q) => q.id === questionId);
  if (!question) return `作答 ${responseValue}`;
  const option = question.options.find((o) => o.value === responseValue);
  if (!option) return `作答 ${responseValue}`;
  return question.isIntro ? option.label : formatScenarioAnswerLabel(option);
}

export function mapResponsesToItems(
  rows: AssessmentResponseRow[],
): AssessmentResponseItem[] {
  return rows
    .map((row) => {
      const question = C_BARQ_QUESTIONS.find((q) => q.id === row.question_id);
      return {
        questionId: row.question_id,
        questionText: question?.text ?? row.question_id,
        answerLabel: resolveResponseLabel(row.question_id, row.response_value),
        responseValue: row.response_value,
        answeredAt: row.answered_at ?? null,
      };
    })
    .sort((a, b) => {
      const indexA = C_BARQ_QUESTIONS.findIndex((q) => q.id === a.questionId);
      const indexB = C_BARQ_QUESTIONS.findIndex((q) => q.id === b.questionId);
      return indexA - indexB;
    });
}
