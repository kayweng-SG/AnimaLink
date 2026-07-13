import {
  parseCheckInLocation,
  type CheckInLocationPayload,
} from '@/lib/tracking/checkInLocationTypes';

export type RecentCheckInLocationKind = 'preset' | 'custom';

export type RecentCheckInLocation = {
  id: string;
  placeName: string;
  presetId: string | null;
  kind: RecentCheckInLocationKind;
  latitude: number | null;
  longitude: number | null;
  lastUsedAt: string;
  useCount: number;
};

type ObservationLike = {
  observed_at?: string | null;
  record_time?: string | null;
  value_json?: Record<string, unknown> | null;
};

export function locationDedupeKey(location: CheckInLocationPayload): string {
  if (location.geo_grid) return `grid:${location.geo_grid}`;
  if (location.place_preset_id && location.place_preset_id !== 'custom') {
    return `preset:${location.place_preset_id}`;
  }
  return `name:${location.place_name.trim().toLowerCase()}`;
}

function classifyLocationKind(
  location: CheckInLocationPayload,
): RecentCheckInLocationKind {
  if (location.place_preset_id && location.place_preset_id !== 'custom') {
    return 'preset';
  }
  return 'custom';
}

export function partitionRecentCheckInLocations(
  locations: RecentCheckInLocation[],
): {
  customLocations: RecentCheckInLocation[];
  presetLocations: RecentCheckInLocation[];
} {
  const customLocations = locations.filter((item) => item.kind === 'custom');
  const presetLocations = locations.filter((item) => item.kind === 'preset');
  return { customLocations, presetLocations };
}

export function aggregateRecentCheckInLocations(
  observations: ObservationLike[],
  options?: { limit?: number; customLimit?: number },
): RecentCheckInLocation[] {
  const limit = options?.limit ?? 12;
  const customLimit = options?.customLimit ?? 8;
  const map = new Map<string, RecentCheckInLocation>();

  for (const row of observations) {
    const location = parseCheckInLocation(row.value_json ?? null);
    if (!location) continue;

    const observedAt = row.observed_at ?? row.record_time ?? '';
    const id = locationDedupeKey(location);
    const existing = map.get(id);

    if (!existing) {
      map.set(id, {
        id,
        placeName: location.place_name,
        presetId: location.place_preset_id ?? null,
        kind: classifyLocationKind(location),
        latitude: location.latitude ?? null,
        longitude: location.longitude ?? null,
        lastUsedAt: observedAt,
        useCount: 1,
      });
      continue;
    }

    existing.useCount += 1;
    if (observedAt && observedAt > existing.lastUsedAt) {
      existing.lastUsedAt = observedAt;
      existing.latitude = location.latitude ?? existing.latitude;
      existing.longitude = location.longitude ?? existing.longitude;
    }
  }

  const sorted = [...map.values()].sort((a, b) =>
    b.lastUsedAt.localeCompare(a.lastUsedAt),
  );
  const customLocations = sorted.filter((item) => item.kind === 'custom');
  const presetLocations = sorted.filter((item) => item.kind === 'preset');
  const selectedCustom = customLocations.slice(0, customLimit);
  const presetSlots = Math.max(0, limit - selectedCustom.length);

  return [...selectedCustom, ...presetLocations.slice(0, presetSlots)];
}

export function recentLocationToFormState(
  item: RecentCheckInLocation,
): import('@/lib/tracking/checkInLocationTypes').CheckInLocationFormState {
  const isPreset =
    item.presetId != null && item.presetId !== 'custom' && item.presetId !== '';

  return {
    presetId: isPreset ? item.presetId : 'custom',
    customName: isPreset ? '' : item.placeName,
    latitude: item.latitude,
    longitude: item.longitude,
    recentKey: item.id,
  };
}
