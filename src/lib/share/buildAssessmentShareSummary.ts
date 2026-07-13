import type { SupabaseClient } from '@supabase/supabase-js';
import type { CBarqAssessmentResultPayload } from '@/lib/cBarqScoring';
import { normalizeCBarqDimensions } from '@/lib/cBarqScoring';
import { fetchCurrentPetMbtiProfile } from '@/lib/assessment/fetchPetMbtiProfile';
import { resolveRadarFromRecord } from '@/lib/assessment/resolveAssessmentRecord';
import { getPetMbtiProfile } from '@/data/petMbtiMatrix';
import {
  computeVitalityIndex,
  mapCBarqToRadarDimensions,
  RADAR_LABEL_ZH,
  type RadarDimensions,
} from '@/lib/mapCBarqToRadar';
import type { ShareSnapshotAssessment } from '@/lib/share/shareTypes';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { AssessmentRecordRow, Database } from '@/types/database';

const REQUEST_TIMEOUT_MS = 15_000;

function resolveCBarqPayload(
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

function buildAssessmentSummaryText(
  mbtiType: string | null,
  radar: RadarDimensions | null,
): string {
  if (!radar && !mbtiType) {
    return '已完成基準測驗，詳細維度請見下方分數。';
  }

  const entries = radar
    ? (Object.keys(RADAR_LABEL_ZH) as (keyof RadarDimensions)[])
        .map((key) => ({ key, label: RADAR_LABEL_ZH[key], score: radar[key] }))
        .sort((a, b) => b.score - a.score)
    : [];

  const top = entries[0];
  const low = entries[entries.length - 1];

  let text = '';
  if (mbtiType) {
    const profile = getPetMbtiProfile(mbtiType);
    text += profile
      ? `PET-MBTI 類型為 ${mbtiType}「${profile.titleZh}」，`
      : `PET-MBTI 類型為 ${mbtiType}，`;
  }
  if (top) {
    text += `性格亮點為${top.label}（${top.score}/10）`;
    if (low && low.key !== top.key) {
      text += `，${low.label}相對較低（${low.score}/10）`;
    }
    text += '。';
  }
  return text || '測驗結果已納入分享快照。';
}

export async function buildAssessmentShareSummary(
  supabase: SupabaseClient<Database>,
  petId: string,
): Promise<ShareSnapshotAssessment | null> {
  try {
    const [mbti, assessmentResult] = await Promise.all([
      fetchCurrentPetMbtiProfile(supabase, petId),
      withTimeout(
        supabase
          .from('assessment_record')
          .select('*')
          .eq('pet_id', petId)
          .order('test_date', { ascending: false })
          .limit(1)
          .maybeSingle(),
        REQUEST_TIMEOUT_MS,
        '讀取測驗紀錄逾時',
      ),
    ]);

    if (assessmentResult.error) throw assessmentResult.error;
    if (!assessmentResult.data && !mbti) return null;

    const row = assessmentResult.data;
    const payload = row ? resolveCBarqPayload(row) : null;
    const radar =
      (row ? resolveRadarFromRecord(row) : null) ??
      (payload ? mapCBarqToRadarDimensions(payload.dimensions) : null);
    const mbtiType = mbti?.mbti_type ?? row?.pet_mbti_type ?? null;

    const dimensions = radar
      ? (Object.keys(RADAR_LABEL_ZH) as (keyof RadarDimensions)[]).map(
          (key) => ({
            key,
            label: RADAR_LABEL_ZH[key],
            score: radar[key],
          }),
        )
      : [];

    return {
      mbtiType,
      framework: row?.framework ?? 'C-BARQ',
      completedAt: row?.test_date ?? mbti?.effective_from ?? null,
      vitalityIndex: radar ? computeVitalityIndex(radar) : null,
      anxietyScore: radar?.anxiety ?? null,
      dimensions,
      summaryText: buildAssessmentSummaryText(mbtiType, radar),
    };
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法組裝測驗分享摘要'));
  }
}
