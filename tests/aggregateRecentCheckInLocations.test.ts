import { describe, expect, it, vi } from 'vitest';
import {
  aggregateRecentCheckInLocations,
  locationDedupeKey,
  recentLocationToFormState,
} from '@/lib/tracking/aggregateRecentCheckInLocations';
import { describeGeolocationError, getDeviceGeolocation } from '@/lib/tracking/getDeviceGeolocation';

describe('aggregateRecentCheckInLocations', () => {
  it('dedupes by preset and keeps latest timestamp', () => {
    const items = aggregateRecentCheckInLocations(
      [
        {
          observed_at: '2026-07-01T10:00:00Z',
          value_json: {
            location: {
              place_name: '公園',
              place_preset_id: 'park',
              location_source: 'preset',
            },
          },
        },
        {
          observed_at: '2026-07-05T10:00:00Z',
          value_json: {
            location: {
              place_name: '公園',
              place_preset_id: 'park',
              location_source: 'preset',
            },
          },
        },
      ],
      { limit: 5 },
    );

    expect(items).toHaveLength(1);
    expect(items[0]?.placeName).toBe('公園');
    expect(items[0]?.useCount).toBe(2);
    expect(items[0]?.lastUsedAt).toBe('2026-07-05T10:00:00Z');
  });

  it('maps recent preset to form state', () => {
    const form = recentLocationToFormState({
      id: 'preset:park',
      placeName: '公園',
      presetId: 'park',
      kind: 'preset',
      latitude: null,
      longitude: null,
      lastUsedAt: '2026-07-05T10:00:00Z',
      useCount: 1,
    });

    expect(form.presetId).toBe('park');
    expect(form.customName).toBe('');
    expect(form.recentKey).toBe('preset:park');
  });

  it('maps recent custom name to form state', () => {
    const form = recentLocationToFormState({
      id: 'name:大安森林公園',
      placeName: '大安森林公園',
      presetId: 'custom',
      kind: 'custom',
      latitude: 25.03,
      longitude: 121.54,
      lastUsedAt: '2026-07-05T10:00:00Z',
      useCount: 3,
    });

    expect(form.presetId).toBe('custom');
    expect(form.customName).toBe('大安森林公園');
    expect(form.latitude).toBe(25.03);
  });

  it('uses geo grid dedupe key', () => {
    const key = locationDedupeKey({
      place_name: '河濱',
      location_source: 'gps',
      geo_grid: '25.034,121.565',
    });
    expect(key).toBe('grid:25.034,121.565');
  });

  it('merges custom locations across pets by name', () => {
    const items = aggregateRecentCheckInLocations(
      [
        {
          observed_at: '2026-07-01T10:00:00Z',
          value_json: {
            location: {
              place_name: '台糖倒孔山',
              place_preset_id: 'custom',
              location_source: 'custom',
            },
          },
        },
        {
          observed_at: '2026-07-03T10:00:00Z',
          value_json: {
            location: {
              place_name: '台糖倒孔山',
              place_preset_id: 'custom',
              location_source: 'custom',
            },
          },
        },
      ],
      { limit: 8, customLimit: 8 },
    );

    expect(items).toHaveLength(1);
    expect(items[0]?.kind).toBe('custom');
    expect(items[0]?.placeName).toBe('台糖倒孔山');
    expect(items[0]?.useCount).toBe(2);
  });
});

describe('describeGeolocationError', () => {
  it('returns friendly timeout message', () => {
    const error = { code: 3, PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 };
    expect(describeGeolocationError(error as GeolocationPositionError)).toContain('逾時');
  });
});

describe('getDeviceGeolocation', () => {
  it('rejects when aborted', async () => {
    const controller = new AbortController();
    const geo = {
      getCurrentPosition: () => {},
      watchPosition: () => 1,
      clearWatch: () => {},
    };
    vi.stubGlobal('navigator', { geolocation: geo });
    vi.stubGlobal('window', { isSecureContext: true });

    const pending = getDeviceGeolocation({ signal: controller.signal });
    controller.abort();

    await expect(pending).rejects.toThrow('已取消定位');
    vi.unstubAllGlobals();
  });
});
