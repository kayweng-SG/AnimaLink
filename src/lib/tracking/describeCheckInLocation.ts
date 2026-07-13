import {
  formatCheckInLocationLabel,
  parseCheckInLocation,
} from '@/lib/tracking/checkInLocationTypes';
import type { DailyBehaviorRecordRow } from '@/types/database';

export function describeRecordLocation(
  record: Pick<DailyBehaviorRecordRow, 'source_metadata'> & {
    value_json?: Record<string, unknown> | null;
  },
): string | null {
  const fromValueJson = parseCheckInLocation(record.value_json ?? null);
  if (fromValueJson) return formatCheckInLocationLabel(fromValueJson);

  const legacy = record.source_metadata?.location;
  if (legacy && typeof legacy === 'object') {
    return formatCheckInLocationLabel(legacy as Parameters<typeof formatCheckInLocationLabel>[0]);
  }

  return null;
}
