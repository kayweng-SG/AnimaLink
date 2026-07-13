import type { CBarqAssessmentResultPayload } from '@/lib/cBarqScoring';
import type { RadarDimensions } from '@/lib/mapCBarqToRadar';

export type AssessmentSessionSummary = {
  status: string;
  completed_at: string | null;
  started_at: string | null;
};

export type AssessmentHistoryItem = {
  id: string;
  sessionId: string | null;
  petId: string;
  completedAt: string;
  framework: string;
  mbtiType: string | null;
  mbtiTitleZh: string | null;
  radar: RadarDimensions | null;
  vitalityIndex: number | null;
  responseCount: number;
  hasFullResult: boolean;
};

export type AssessmentResponseItem = {
  questionId: string;
  questionText: string;
  answerLabel: string;
  responseValue: number;
  answeredAt: string | null;
};

export type AssessmentDetail = AssessmentHistoryItem & {
  assessmentResult: CBarqAssessmentResultPayload | null;
  responses: AssessmentResponseItem[];
};
