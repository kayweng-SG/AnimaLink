import type { SupabaseClient } from '@supabase/supabase-js';
import { DAILY_TRACKING_ITEMS } from '@/data/trackingCategories';
import {
  TRACKING_SUB_CATEGORY_ICONS,
  TRACKING_SUB_CATEGORY_LABELS,
} from '@/data/trackingCategories';
import { fetchMegaPet } from '@/lib/fetchMegaPet';
import type { CBarqAssessmentResultPayload } from '@/lib/cBarqScoring';
import {
  computeVitalityIndex,
  mapCBarqToRadarDimensions,
  type RadarDimensions,
} from '@/lib/mapCBarqToRadar';
import { fetchStreakSummary, type StreakSummary } from '@/lib/gamification/fetchStreakSummary';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type {
  AssessmentRecordRow,
  DailyBehaviorRecordRow,
  Database,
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
  radarDimensions: RadarDimensions | null;
  vitalityIndex: number | null;
  anxietyScore: number | null;
  hasCompletedAssessment: boolean;
  todos: DashboardTodoItem[];
  completionRate: number;
  lastCheckIn: LastCheckInSummary;
  streak: StreakSummary;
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
    return row.assessment_result;
  }
  if (row.strangeraggr == null) return null;

  return {
    framework: 'C-BARQ',
    computed_at: row.test_date ?? new Date().toISOString(),
    dimensions: {
      stranger_directed_aggression: row.strangeraggr ?? 1,
      owner_directed_aggression: row.owneraggr ?? 1,
      dog_directed_aggression: row.dogaggr ?? 1,
      dog_fear: row.dogfear ?? 1,
      separation_related_problems: row.sepprobs ?? 1,
      excitability: row.excitability ?? 1,
      attachment_attention_seeking: row.attachatten ?? 1,
    },
    db_columns: {},
    raw: {} as CBarqAssessmentResultPayload['raw'],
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

export async function fetchDashboardSnapshot(
  supabase: SupabaseClient<Database>,
  ownerId: string,
): Promise<DashboardSnapshot> {
  try {
    const pet = await withTimeout(
      fetchMegaPet(supabase, ownerId),
      REQUEST_TIMEOUT_MS,
      '資料讀取逾時，請稍後再試',
    );

    const { start, end } = getLocalDayBounds();

    const [assessmentResult, todayResult] = await withTimeout(
      Promise.all([
        supabase
          .from('assessment_record')
          .select('*')
          .eq('pet_id', pet.id)
          .order('test_date', { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase
          .from('daily_behavior_record')
          .select('*')
          .eq('pet_id', pet.id)
          .gte('record_time', start)
          .lte('record_time', end)
          .order('record_time', { ascending: false }),
      ]),
      REQUEST_TIMEOUT_MS,
      '儀表板資料讀取逾時，請稍後再試',
    );

    if (assessmentResult.error) throw assessmentResult.error;
    if (todayResult.error) throw todayResult.error;

    const latestAssessment = assessmentResult.data;
    const todayRecords = todayResult.data ?? [];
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

    const streak = await fetchStreakSummary(supabase, pet.id);

    return {
      pet,
      latestAssessment,
      radarDimensions,
      vitalityIndex,
      anxietyScore,
      hasCompletedAssessment,
      todos,
      completionRate,
      lastCheckIn: findLastCheckIn(todayRecords),
      streak,
    };
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法載入儀表板資料'));
  }
}
