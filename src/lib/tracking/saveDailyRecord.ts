import type { SupabaseClient } from '@supabase/supabase-js';
import { AnalyticsEvents } from '@/lib/analyticsEvents';
import { trackEvent } from '@/lib/analytics';
import { saveBehaviorObservation } from '@/lib/behavior/saveBehaviorObservation';
import {
  toMetricKey,
  toRecordDateKey,
  toRecordHourIso,
} from '@/lib/behavior/recordTimeKeys';
import { runBehaviorDataPipeline } from '@/lib/behavior/recomputeBehaviorPipeline';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type {
  BehaviorObservationRow,
  DailyBehaviorRecordInsert,
  DailyBehaviorRecordRow,
  Database,
} from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

export type SaveDailyRecordOptions = {
  observedAt?: string;
  createdBy?: string;
};

function normalizeDataSource(
  source?: DailyBehaviorRecordInsert['data_source'],
): 'manual' | 'iot' {
  if (source?.toLowerCase() === 'iot') return 'iot';
  return 'manual';
}

/**
 * 寫入 behavior_observation（一方數據主表）並同步 legacy daily_behavior_record。
 */
export async function saveDailyRecord(
  supabase: SupabaseClient<Database>,
  petId: string,
  record: Omit<DailyBehaviorRecordInsert, 'pet_id'>,
  options?: SaveDailyRecordOptions,
): Promise<BehaviorObservationRow> {
  const observedAt = options?.observedAt ?? new Date().toISOString();
  const observedDate = new Date(observedAt);
  const dataSource = normalizeDataSource(record.data_source);
  const createdBy = options?.createdBy;

  try {
    const observation = await saveBehaviorObservation(
      supabase,
      petId,
      {
        category: record.category,
        sub_category: record.sub_category,
        value_numeric: record.value_numeric,
        value_rating: record.value_rating,
        value_json: record.value_json,
        visual_tag: record.visual_tag,
        emotion_tag: record.emotion_tag,
        memo: record.memo,
        data_source: dataSource,
        observed_at: observedAt,
        created_by: createdBy,
      },
      createdBy,
    );

    const legacyRow: DailyBehaviorRecordInsert = {
      ...record,
      pet_id: petId,
      data_source: dataSource.toUpperCase() as 'MANUAL' | 'IOT',
      record_hour: toRecordHourIso(observedDate),
      record_date: toRecordDateKey(observedDate),
      metric_key: toMetricKey(record.sub_category),
      verification_status: 'raw',
      created_by: createdBy,
    };

    const { error: legacyError } = await withTimeout(
      supabase.from('daily_behavior_record').insert({
        ...legacyRow,
        record_time: observedAt,
      }),
      REQUEST_TIMEOUT_MS,
      '同步 legacy 打卡紀錄逾時',
    );

    if (legacyError) {
      trackEvent(AnalyticsEvents.TRACK_RECORD_FAILED, {
        sub_category: record.sub_category,
        message: getErrorMessage(legacyError),
        layer: 'daily_behavior_record_mirror',
      });
    }

    const locationMeta = record.value_json?.location;
    const locationSource =
      locationMeta &&
      typeof locationMeta === 'object' &&
      'location_source' in locationMeta
        ? String((locationMeta as { location_source?: string }).location_source)
        : null;

    trackEvent(AnalyticsEvents.TRACK_RECORD_SAVED, {
      sub_category: record.sub_category,
      category: record.category,
      pet_id: petId,
      record_hour: observation.record_hour,
      has_location: Boolean(locationMeta),
      location_source: locationSource,
    });

    try {
      await runBehaviorDataPipeline(
        supabase,
        petId,
        observation.record_date ?? toRecordDateKey(observedDate),
      );
    } catch (pipelineError) {
      trackEvent(AnalyticsEvents.BEHAVIOR_PIPELINE_FAILED, {
        pet_id: petId,
        message: getErrorMessage(pipelineError),
      });
    }

    return observation;
  } catch (error) {
    trackEvent(AnalyticsEvents.TRACK_RECORD_FAILED, {
      sub_category: record.sub_category,
      message: getErrorMessage(error),
    });
    throw new Error(`打卡失敗：${getErrorMessage(error)}`);
  }
}

/** 將 behavior_observation 映射為與 legacy 相容的列（供既有 UI 使用） */
export function mapObservationToDailyRow(
  row: BehaviorObservationRow,
): DailyBehaviorRecordRow {
  return {
    id: row.id,
    pet_id: row.pet_id,
    record_time: row.observed_at,
    category: row.category,
    sub_category: row.sub_category,
    value_numeric: row.value_numeric,
    value_rating: row.value_rating,
    value_json: row.value_json,
    visual_tag: row.visual_tag,
    emotion_tag: row.emotion_tag,
    memo: row.memo,
    data_source: row.data_source,
    record_hour: row.record_hour,
    record_date: row.record_date,
    metric_key: row.metric_key,
    verification_status: row.verification_status,
    source_metadata: row.source_metadata,
    created_by: row.created_by,
    status: row.status,
    create_date: row.create_date,
    delete_date: row.delete_date,
  };
}
