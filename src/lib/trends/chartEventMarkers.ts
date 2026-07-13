import type { PetExternalEventRow } from '@/types/database';
import type { TrendDayPoint } from '@/lib/trends/aggregateBehaviorTrends';
import { EXTERNAL_EVENT_TYPE_LABELS } from '@/lib/trends/fetchExternalEvents';

export type EventMarkerIndex = Map<number, PetExternalEventRow[]>;

export function buildEventMarkerIndex(
  series: TrendDayPoint[],
  events: PetExternalEventRow[],
): EventMarkerIndex {
  const dateToIndex = new Map(series.map((point, index) => [point.date, index]));
  const byIndex: EventMarkerIndex = new Map();

  for (const event of events) {
    const index = dateToIndex.get(event.event_date);
    if (index == null) continue;
    const list = byIndex.get(index) ?? [];
    list.push(event);
    byIndex.set(index, list);
  }

  return byIndex;
}

export function formatEventMarkerLabel(events: PetExternalEventRow[]): string {
  return events
    .map((e) => EXTERNAL_EVENT_TYPE_LABELS[e.event_type] ?? e.event_type)
    .join('、');
}
