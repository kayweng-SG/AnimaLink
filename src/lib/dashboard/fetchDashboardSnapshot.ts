import type { SupabaseClient } from '@supabase/supabase-js';
import { DAILY_TRACKING_ITEMS } from '@/data/trackingCategories';
import {
  TRACKING_SUB_CATEGORY_ICONS,
  TRACKING_SUB_CATEGORY_LABELS,
} from '@/data/trackingCategories';
import type { CBarqAssessmentResultPayload } from '@/lib/cBarqScoring';
import { normalizeCBarqDimensions } from '@/lib/cBarqScoring';
import { runBehaviorDataPipeline } from '@/lib/behavior/recomputeBehaviorPipeline';
import { evaluateDynamicAlerts } from '@/lib/alerts/evaluateDynamicAlerts';
import { fetchOpenAlerts } from '@/lib/alerts/fetchOpenAlerts';
import { fetchPetMetricBaselines, type PersonalBaselinesSnapshot } from '@/lib/baseline/fetchPetMetricBaselines';
import { fetchCurrentPetMbtiProfile } from '@/lib/assessment/fetchPetMbtiProfile';
import {
  computeTodayInstantScores,
} from '@/lib/dashboard/computeTodayInstantScores';
import {
  computeVitalityIndex,
  mapCBarqToRadarDimensions,
  type RadarDimensions,
} from '@/lib/mapCBarqToRadar';
import { fetchStreakSummary, type StreakSummary } from '@/lib/gamification/fetchStreakSummary';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import { mapObservationToDailyRow } from '@/lib/tracking/saveDailyRecord';
import { fetchBehaviorObservationsForPet } from '@/lib/behavior/saveBehaviorObservation';
import type {
  AlertEventRow,
  AssessmentRecordRow,
  DailyBehaviorRecordRow,
  Database,
  PetMbtiProfileRow,
  PetRow,
} from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

export type DashboardTodoItem = {
  id: string;
  label: string;
  icon: string;
  path: string;
  completed: boolean;
};

export type LastCheckInSummary = {
  subCategory: string;
  label: string;
  icon: string;
  recordTime: string;
} | null;

export type DashboardSnapshot = {
  pet: PetRow;
  latestAssessment: AssessmentRecordRow | null;
  petMbtiProfile: PetMbtiProfileRow | null;
  radarDimensions: RadarDimensions | null;
  vitalityIndex: number | null;
  anxietyScore: number | null;
  todayPhysioScore: number | null;
  todayEmotionScore: number | null;
  hasCompletedAssessment: boolean;
  todos: DashboardTodoItem[];
  completionRate: number;
  lastCheckIn: LastCheckInSummary;
  streak: StreakSummary;
  openAlerts: AlertEventRow[];
  personalBaselines: PersonalBaselinesSnapshot;
};

function getLocalDayBounds(): { start: string; end: string } {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  return { start: start.toISOString(), end: end.toISOString() };
}

function isAssessmentComplete(row: AssessmentRecordRow | null): boolean {
  if (!row) return false;
  if (row.assessment_result) return true;
  return row.strangeraggr != null && row.strangeraggr >= 1;
}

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

function buildTodos(
  todayBySubCategory: Set<string>,
  hasAssessment: boolean,
): DashboardTodoItem[] {
  const trackTodos: DashboardTodoItem[] = DAILY_TRACKING_ITEMS.map((item) => ({
    id: item.subCategory,
    label: item.label,
    icon: item.icon,
    path: item.path,
    completed: todayBySubCategory.has(item.subCategory),
  }));

  const assessmentTodo: DashboardTodoItem = {
    id: 'ASSESSMENT',
    label: '基準測驗',
    icon: '📋',
    path: '/assessment',
    completed: hasAssessment,
  };

  return [...trackTodos, assessmentTodo];
}

function findLastCheckIn(
  records: DailyBehaviorRecordRow[],
): LastCheckInSummary {
  if (records.length === 0) return null;

  const sorted = [...records].sort(
    (a, b) =>
      new Date(b.record_time ?? 0).getTime() -
      new Date(a.record_time ?? 0).getTime(),
  );
  const latest = sorted[0];
  const sub = latest.sub_category;

  return {
    subCategory: sub,
    label: TRACKING_SUB_CATEGORY_LABELS[sub] ?? sub,
    icon: TRACKING_SUB_CATEGORY_ICONS[sub] ?? '✏️',
    recordTime: latest.record_time ?? new Date().toISOString(),
  };
}

export type FetchDashboardSnapshotOptions = {
  /** 是否同步跑行為管線與動態預警（首頁初次載入用；背景刷新可關閉以加速） */
  syncAlerts?: boolean;
};

export async function fetchDashboardSnapshot(
  supabase: SupabaseClient<Database>,
  pet: PetRow,
  options: FetchDashboardSnapshotOptions = {},
): Promise<DashboardSnapshot> {
  try {
    const { start, end } = getLocalDayBounds();

    const [assessmentResult, todayObservations, petMbtiProfile] = await withTimeout(
      Promise.all([
        supabase
          .from('assessment_record')
          .select('*')
          .eq('pet_id', pet.id)
          .order('test_date', { ascending: false })
          .limit(1)
          .maybeSingle(),
        fetchBehaviorObservationsForPet(supabase, pet.id, {
          sinceIso: start,
          untilIso: end,
        }),
        fetchCurrentPetMbtiProfile(supabase, pet.id),
      ]),
      REQUEST_TIMEOUT_MS,
      '儀表板資料讀取逾時，請稍後再試',
    );

    if (assessmentResult.error) throw assessmentResult.error;

    let todayRecords: DailyBehaviorRecordRow[] = todayObservations.map(
      mapObservationToDailyRow,
    );

    if (todayRecords.length === 0) {
      const legacyResult = await withTimeout(
        supabase
          .from('daily_behavior_record')
          .select('*')
          .eq('pet_id', pet.id)
          .gte('record_time', start)
          .lte('record_time', end)
          .order('record_time', { ascending: false }),
        REQUEST_TIMEOUT_MS,
        '讀取今日 legacy 紀錄逾時',
      );
      if (legacyResult.error) throw legacyResult.error;
      todayRecords = legacyResult.data ?? [];
    }

    const latestAssessment = assessmentResult.data;
    const hasCompletedAssessment = isAssessmentComplete(latestAssessment);

    const todaySubCategories = new Set(
      todayRecords.map((r) => r.sub_category.toUpperCase()),
    );

    const todos = buildTodos(todaySubCategories, hasCompletedAssessment);
    const completedCount = todos.filter((t) => t.completed).length;
    const completionRate =
      todos.length > 0 ? completedCount / todos.length : 0;

    let radarDimensions: RadarDimensions | null = null;
    let vitalityIndex: number | null = null;
    let anxietyScore: number | null = null;

    if (latestAssessment && hasCompletedAssessment) {
      const payload = resolveCBarqPayload(latestAssessment);
      if (payload) {
        radarDimensions = mapCBarqToRadarDimensions(payload.dimensions);
        vitalityIndex = computeVitalityIndex(radarDimensions);
        anxietyScore = radarDimensions.anxiety;
      }
    }

    const { physioScore, emotionScore } = computeTodayInstantScores(todayRecords);

    const syncAlerts = options.syncAlerts !== false;
    if (syncAlerts) {
      const todayDateKey = new Date().toISOString().slice(0, 10);
      try {
        await runBehaviorDataPipeline(supabase, pet.id, todayDateKey);
        await evaluateDynamicAlerts(supabase, pet.id, {
          todayActivity: physioScore,
          todayEmotion: emotionScore,
        });
      } catch {
        // 預警評估失敗不阻擋儀表板載入
      }
    }

    const [streak, openAlerts, personalBaselines] = await Promise.all([
      fetchStreakSummary(supabase, pet.id),
      fetchOpenAlerts(supabase, pet.id, 5),
      fetchPetMetricBaselines(supabase, pet.id),
    ]);

    return {
      pet,
      latestAssessment,
      petMbtiProfile,
      radarDimensions,
      vitalityIndex,
      anxietyScore,
      todayPhysioScore: physioScore,
      todayEmotionScore: emotionScore,
      hasCompletedAssessment,
      todos,
      completionRate,
      lastCheckIn: findLastCheckIn(todayRecords),
      streak,
      openAlerts,
      personalBaselines,
    };
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法載入儀表板資料'));
  }
}
