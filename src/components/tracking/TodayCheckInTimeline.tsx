import {
  TRACKING_SUB_CATEGORY_ICONS,
  TRACKING_SUB_CATEGORY_LABELS,
} from '@/data/trackingCategories';
import { resolveEffectiveRating } from '@/lib/behavior/resolveEffectiveRating';
import { describeRecordLocation } from '@/lib/tracking/describeCheckInLocation';
import { describePlayRecord } from '@/lib/tracking/describePlayRecord';
import { getPoopMoodLabel } from '@/data/poopMoodReference';
import { formatRecordTimeDisplay } from '@/lib/tracking/recordDateTime';
import type { DailyBehaviorRecordRow } from '@/types/database';

type TodayCheckInTimelineProps = {
  records: DailyBehaviorRecordRow[];
};

function describeRecord(record: DailyBehaviorRecordRow): string {
  const sub = record.sub_category.toUpperCase();
  const rating = resolveEffectiveRating(record);
  const parts: string[] = [];

  if (sub === 'WALK' && record.value_numeric != null) {
    parts.push(`${record.value_numeric} 分鐘`);
  } else if (sub === 'PLAY') {
    parts.push(describePlayRecord(record));
  } else if (sub === 'POOP' && record.emotion_tag) {
    parts.push(getPoopMoodLabel(record.emotion_tag) ?? '已紀錄');
  } else if (rating != null) {
    parts.push(`評分 ${rating}/5`);
  } else if (record.emotion_tag) {
    parts.push(String(record.emotion_tag));
  } else {
    parts.push('已紀錄');
  }

  const locationLabel = describeRecordLocation(record);
  if (locationLabel) {
    parts.push(`📍 ${locationLabel}`);
  }

  return parts.join(' · ');
}

export default function TodayCheckInTimeline({ records }: TodayCheckInTimelineProps) {
  if (records.length === 0) return null;

  const sorted = [...records].sort(
    (a, b) =>
      new Date(b.record_time ?? 0).getTime() - new Date(a.record_time ?? 0).getTime(),
  );

  return (
    <section className="mt-6 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
      <p className="text-xs font-bold text-gray-500">今日紀錄時間軸</p>
      <p className="mt-1 text-[10px] text-gray-400">依紀錄時間排序，可多次打卡同一項目</p>

      <ul className="mt-3 space-y-2">
        {sorted.map((record) => {
          const sub = record.sub_category.toUpperCase();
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
                <p className="text-[10px] text-gray-500">{describeRecord(record)}</p>
              </div>
              <time
                dateTime={record.record_time ?? undefined}
                className="shrink-0 text-[10px] font-bold text-orange-700"
              >
                {formatRecordTimeDisplay(record.record_time)}
              </time>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
