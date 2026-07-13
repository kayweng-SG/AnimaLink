import {
  TRACKING_SUB_CATEGORY_ICONS,
  TRACKING_SUB_CATEGORY_LABELS,
} from '@/data/trackingCategories';
import type { BehaviorTrendSnapshot } from '@/lib/trends/aggregateBehaviorTrends';
import { EXTERNAL_EVENT_TYPE_LABELS } from '@/lib/trends/fetchExternalEvents';
import type { PetExternalEventRow } from '@/types/database';

type CategoryHeatmapProps = {
  snapshot: BehaviorTrendSnapshot;
  externalEvents?: PetExternalEventRow[];
};

function cellColor(rating: number | null, hasRecord: boolean): string {
  if (!hasRecord) return 'bg-gray-100';
  if (rating == null) return 'bg-orange-100';
  if (rating >= 4) return 'bg-green-300';
  if (rating >= 3) return 'bg-green-100';
  if (rating >= 2) return 'bg-amber-100';
  return 'bg-rose-100';
}

function buildEventsByDate(
  events: PetExternalEventRow[],
): Map<string, PetExternalEventRow[]> {
  const map = new Map<string, PetExternalEventRow[]>();
  for (const event of events) {
    const date = event.event_date?.slice(0, 10);
    if (!date) continue;
    const list = map.get(date) ?? [];
    list.push(event);
    map.set(date, list);
  }
  return map;
}

export default function CategoryHeatmap({
  snapshot,
  externalEvents = [],
}: CategoryHeatmapProps) {
  const dates = snapshot.series.map((p) => p.date);
  const categories = ['WAKE', 'POOP', 'WALK', 'PLAY', 'MOOD'];
  const eventsByDate = buildEventsByDate(externalEvents);

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[280px] border-collapse text-[10px]">
        <thead>
          <tr>
            <th className="py-1 pr-2 text-left font-bold text-gray-500">項目</th>
            {snapshot.series.map((day) => {
              const dayEvents = eventsByDate.get(day.date) ?? [];
              const eventTitle =
                dayEvents.length > 0
                  ? dayEvents
                      .map(
                        (e) =>
                          EXTERNAL_EVENT_TYPE_LABELS[e.event_type] ??
                          e.event_type,
                      )
                      .join('、')
                  : undefined;

              return (
                <th key={day.date} className="px-0.5 py-1 font-bold text-gray-500">
                  <div className="flex flex-col items-center gap-0.5">
                    <span>{day.label}</span>
                    {dayEvents.length > 0 && (
                      <span
                        className="inline-block h-1.5 w-1.5 rounded-full bg-violet-500"
                        title={eventTitle}
                        aria-label={`外部事件：${eventTitle}`}
                      />
                    )}
                  </div>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {categories.map((sub) => (
            <tr key={sub}>
              <td className="py-1 pr-2 font-medium text-gray-700">
                <span aria-hidden>{TRACKING_SUB_CATEGORY_ICONS[sub]}</span>{' '}
                {TRACKING_SUB_CATEGORY_LABELS[sub]}
              </td>
              {dates.map((date) => {
                const cell = snapshot.heatmap.find(
                  (h) => h.date === date && h.subCategory === sub,
                );
                const dayEvents = eventsByDate.get(date) ?? [];
                const eventHint =
                  dayEvents.length > 0
                    ? ` · 外部事件：${dayEvents
                        .map(
                          (e) =>
                            EXTERNAL_EVENT_TYPE_LABELS[e.event_type] ??
                            e.event_type,
                        )
                        .join('、')}`
                    : '';

                return (
                  <td key={`${sub}-${date}`} className="p-0.5">
                    <div
                      title={
                        cell?.hasRecord && cell.rating != null
                          ? `${cell.rating}/5${eventHint}`
                          : `未打卡${eventHint}`
                      }
                      className={`mx-auto h-6 w-6 rounded-md ring-2 ring-transparent ${
                        dayEvents.length > 0 ? 'ring-violet-200' : ''
                      } ${cellColor(cell?.rating ?? null, cell?.hasRecord ?? false)}`}
                    />
                  </td>
                );
              })}
            </tr>
          ))}

          {externalEvents.length > 0 && (
            <tr>
              <td className="py-1 pr-2 font-medium text-violet-700">
                <span aria-hidden>📌</span> 外部事件
              </td>
              {dates.map((date) => {
                const dayEvents = eventsByDate.get(date) ?? [];
                const title =
                  dayEvents.length > 0
                    ? dayEvents
                        .map(
                          (e) =>
                            EXTERNAL_EVENT_TYPE_LABELS[e.event_type] ??
                            e.event_type,
                        )
                        .join('、')
                    : '無';

                return (
                  <td key={`event-${date}`} className="p-0.5 text-center">
                    <div
                      title={title}
                      className={`mx-auto flex h-6 w-6 items-center justify-center rounded-md text-[9px] ${
                        dayEvents.length > 0
                          ? 'bg-violet-100 font-bold text-violet-700'
                          : 'bg-transparent text-gray-300'
                      }`}
                    >
                      {dayEvents.length > 0 ? '●' : '·'}
                    </div>
                  </td>
                );
              })}
            </tr>
          )}
        </tbody>
      </table>

      {externalEvents.length > 0 && (
        <p className="mt-2 text-[10px] text-violet-600">
          紫色標記為外部事件日期，可與打卡熱力交叉比對
        </p>
      )}
    </div>
  );
}
