/** 打卡地點 payload（存於 behavior_observation.value_json.location） */

export type CheckInLocationSource = 'preset' | 'gps' | 'custom';

export type CheckInLocationPayload = {
  place_name: string;
  place_preset_id?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  location_source: CheckInLocationSource;
  /** 約 100m 網格，預留寵物地圖／還有誰在這裡 */
  geo_grid?: string | null;
};

export type CheckInLocationFormState = {
  presetId: string | null;
  customName: string;
  latitude: number | null;
  longitude: number | null;
  /** 對應最近地點列表的 dedupe id，僅 UI 選取狀態用 */
  recentKey?: string | null;
};

export const CHECK_IN_LOCATION_JSON_KEY = 'location';

function roundCoord(value: number, decimals = 3): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function toGeoGrid(latitude: number, longitude: number): string {
  return `${roundCoord(latitude)},${roundCoord(longitude)}`;
}

export function parseCheckInLocation(
  valueJson?: Record<string, unknown> | null,
): CheckInLocationPayload | null {
  if (!valueJson) return null;
  const raw = valueJson[CHECK_IN_LOCATION_JSON_KEY];
  if (!raw || typeof raw !== 'object') return null;

  const location = raw as Partial<CheckInLocationPayload>;
  if (!location.place_name?.trim()) return null;

  return {
    place_name: location.place_name.trim(),
    place_preset_id: location.place_preset_id ?? null,
    latitude: location.latitude ?? null,
    longitude: location.longitude ?? null,
    location_source: location.location_source ?? 'custom',
    geo_grid: location.geo_grid ?? null,
  };
}

export function formatCheckInLocationLabel(
  location: CheckInLocationPayload | null,
): string | null {
  if (!location) return null;
  if (location.location_source === 'gps') {
    return `${location.place_name}（定位）`;
  }
  return location.place_name;
}

export function buildCheckInLocationPayload(
  state: CheckInLocationFormState | null,
  presetLabelById: (id: string) => string | undefined,
): CheckInLocationPayload | null {
  if (!state) return null;

  const hasGps =
    state.latitude != null &&
    state.longitude != null &&
    Number.isFinite(state.latitude) &&
    Number.isFinite(state.longitude);

  if (state.presetId && state.presetId !== 'custom') {
    const label = presetLabelById(state.presetId);
    if (!label) return null;

    return {
      place_name: label,
      place_preset_id: state.presetId,
      latitude: hasGps ? roundCoord(state.latitude!) : null,
      longitude: hasGps ? roundCoord(state.longitude!) : null,
      location_source: hasGps ? 'gps' : 'preset',
      geo_grid: hasGps ? toGeoGrid(state.latitude!, state.longitude!) : null,
    };
  }

  const customName = state.customName.trim();
  if (!customName) return null;

  return {
    place_name: customName,
    place_preset_id: 'custom',
    latitude: hasGps ? roundCoord(state.latitude!) : null,
    longitude: hasGps ? roundCoord(state.longitude!) : null,
    location_source: hasGps ? 'gps' : 'custom',
    geo_grid: hasGps ? toGeoGrid(state.latitude!, state.longitude!) : null,
  };
}

export function buildValueJsonWithLocation(
  location: CheckInLocationPayload | null,
): Record<string, unknown> | undefined {
  if (!location) return undefined;
  return { [CHECK_IN_LOCATION_JSON_KEY]: location };
}

/** 表單已啟用地點但未完成選擇時為 false；未啟用地點則為 true */
export function isCheckInLocationFormReady(
  state: CheckInLocationFormState | null,
): boolean {
  if (!state) return true;
  if (state.recentKey) return true;
  if (state.presetId && state.presetId !== 'custom') return true;
  if (state.presetId === 'custom' && state.customName.trim()) return true;
  return false;
}
