import { useState } from 'react';
import PoopOverrideCard from '@/components/tracking/PoopOverrideCard';
import {
  TRACKING_SUB_CATEGORY_ICONS,
  TRACKING_SUB_CATEGORY_LABELS,
} from '@/data/trackingCategories';
import { useAuth } from '@/hooks/useAuth';
import { applyBehaviorOverride } from '@/lib/behavior/applyBehaviorOverride';
import { resolveEffectiveRating } from '@/lib/behavior/resolveEffectiveRating';
import { AnalyticsEvents } from '@/lib/analyticsEvents';
import { trackEvent } from '@/lib/analytics';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { describeRecordLocation } from '@/lib/tracking/describeCheckInLocation';
import { describePlayRecord } from '@/lib/tracking/describePlayRecord';
import { formatRecordTimeDisplay } from '@/lib/tracking/recordDateTime';
import type { DailyBehaviorRecordRow } from '@/types/database';

type TodayRecordsPanelProps = {
  records: DailyBehaviorRecordRow[];
  petId: string;
  onUpdated: () => void;
};

function sourceLabel(source?: string | null, verification?: string | null): string {
  if (verification === 'human_verified') return '已人工確認';
  if (source === 'iot' || source === 'IOT') return 'IoT';
  if (source === 'manual' || source === 'MANUAL') return '手動';
  return source ?? '未知';
}

function pendingOverrideRecords(records: DailyBehaviorRecordRow[]): DailyBehaviorRecordRow[] {
  return records.filter(
    (record) =>
      record.verification_status !== 'human_verified' &&
      record.verification_status !== 'superseded',
  );
}

export default function TodayRecordsPanel({
  records,
  petId,
  onUpdated,
}: TodayRecordsPanelProps) {
  const { user, supabase } = useAuth();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pendingRecords = pendingOverrideRecords(records);

  if (pendingRecords.length === 0) return null;

  const handleVerify = async (record: DailyBehaviorRecordRow) => {
    if (!supabase || !user) return;
    if (record.verification_status === 'human_verified') return;

    setBusyId(record.id);
    setError(null);

    try {
      await applyBehaviorOverride(supabase, {
        observationId: record.id,
        petId,
        userId: user.id,
        overrideReason: '飼主人工確認此筆紀錄',
        overrideRating: resolveEffectiveRating(record) ?? undefined,
        overrideNumeric: record.value_numeric ?? undefined,
        overrideVisualTag: record.visual_tag ?? undefined,
        overrideEmotionTag: record.emotion_tag ?? undefined,
      });

      trackEvent(AnalyticsEvents.BEHAVIOR_OVERRIDE_APPLIED, {
        pet_id: petId,
        sub_category: record.sub_category,
      });

      onUpdated();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const poopRecords = pendingRecords.filter(
    (r) => r.sub_category.toUpperCase() === 'POOP',
  );
  const otherRecords = pendingRecords.filter(
    (r) => r.sub_category.toUpperCase() !== 'POOP',
  );

  return (
    <section className="mt-6 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
      <p className="text-xs font-bold text-gray-500">今日紀錄 · Data Override</p>
      <p className="mt-1 text-[10px] text-gray-400">
        便便紀錄需完整確認形狀／顏色／份量／狀態；其他項目可一鍵確認。
      </p>

      <ul className="mt-3 space-y-2">
        {poopRecords.map((record) => (
          <PoopOverrideCard
            key={record.id}
            record={record}
            petId={petId}
            onUpdated={onUpdated}
          />
        ))}

        {otherRecords.map((record) => {
          const sub = record.sub_category.toUpperCase();
          const rating = resolveEffectiveRating(record);
          const locationLabel = describeRecordLocation(record);

          return (
            <li
              key={record.id}
              className="flex items-center gap-3 rounded-xl border border-gray-100 bg-gray-50/80 px-3 py-2.5"
            >
              <span className="text-lg" aria-hidden>
                {TRACKING_SUB_CATEGORY_ICONS[sub] ?? '✏️'}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-gray-800">
                  {TRACKING_SUB_CATEGORY_LABELS[sub] ?? sub}
                </p>
                <p className="text-[10px] text-gray-500">
                  {formatRecordTimeDisplay(record.record_time)}
                  {' · '}
                  {sourceLabel(record.data_source, record.verification_status)}
                  {sub === 'PLAY'
                    ? ` · ${describePlayRecord(record)}`
                    : rating != null
                      ? ` · 評分 ${rating}`
                      : ''}
                  {record.value_numeric != null && sub === 'WALK'
                    ? ` · ${record.value_numeric} 分鐘`
                    : ''}
                  {locationLabel ? ` · 📍 ${locationLabel}` : ''}
                </p>
              </div>
              <button
                type="button"
                disabled={busyId === record.id}
                onClick={() => void handleVerify(record)}
                className="shrink-0 rounded-lg bg-orange-100 px-2.5 py-1.5 text-[10px] font-bold text-orange-700 hover:bg-orange-200 disabled:opacity-50"
              >
                {busyId === record.id ? '處理中…' : '人工確認'}
              </button>
            </li>
          );
        })}
      </ul>

      {error && (
        <p role="alert" className="mt-2 text-xs text-red-600">
          {error}
        </p>
      )}
    </section>
  );
}
