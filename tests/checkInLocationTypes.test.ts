import { describe, expect, it } from 'vitest';
import {
  buildCheckInLocationPayload,
  buildValueJsonWithLocation,
  formatCheckInLocationLabel,
  isCheckInLocationFormReady,
  parseCheckInLocation,
  toGeoGrid,
} from '@/lib/tracking/checkInLocationTypes';

const presetLabel = (id: string) =>
  ({ park: '公園', custom: '自訂地點' })[id];

describe('checkInLocationTypes', () => {
  it('builds preset location without gps', () => {
    const payload = buildCheckInLocationPayload(
      { presetId: 'park', customName: '', latitude: null, longitude: null },
      presetLabel,
    );
    expect(payload).toEqual({
      place_name: '公園',
      place_preset_id: 'park',
      latitude: null,
      longitude: null,
      location_source: 'preset',
      geo_grid: null,
    });
  });

  it('builds gps location with rounded coords and geo grid', () => {
    const payload = buildCheckInLocationPayload(
      {
        presetId: 'park',
        customName: '',
        latitude: 25.0338123,
        longitude: 121.5645123,
      },
      presetLabel,
    );
    expect(payload?.latitude).toBe(25.034);
    expect(payload?.longitude).toBe(121.565);
    expect(payload?.geo_grid).toBe(toGeoGrid(25.0338123, 121.5645123));
    expect(payload?.location_source).toBe('gps');
  });

  it('builds custom location name', () => {
    const payload = buildCheckInLocationPayload(
      {
        presetId: 'custom',
        customName: ' 大安森林公園 ',
        latitude: null,
        longitude: null,
      },
      presetLabel,
    );
    expect(payload?.place_name).toBe('大安森林公園');
    expect(payload?.location_source).toBe('custom');
  });

  it('serializes to value_json', () => {
    const payload = buildCheckInLocationPayload(
      { presetId: 'park', customName: '', latitude: null, longitude: null },
      presetLabel,
    );
    expect(buildValueJsonWithLocation(payload)).toEqual({
      location: payload,
    });
  });

  it('parses and formats location label', () => {
    const valueJson = buildValueJsonWithLocation(
      buildCheckInLocationPayload(
        { presetId: 'park', customName: '', latitude: null, longitude: null },
        presetLabel,
      ),
    );
    const parsed = parseCheckInLocation(valueJson);
    expect(formatCheckInLocationLabel(parsed)).toBe('公園');
  });

  it('validates incomplete location form', () => {
    expect(isCheckInLocationFormReady(null)).toBe(true);
    expect(
      isCheckInLocationFormReady({
        presetId: 'park',
        customName: '',
        latitude: null,
        longitude: null,
      }),
    ).toBe(true);
    expect(
      isCheckInLocationFormReady({
        presetId: 'custom',
        customName: '',
        latitude: null,
        longitude: null,
      }),
    ).toBe(false);
  });
});
