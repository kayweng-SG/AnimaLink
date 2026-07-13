import { useRef, useState } from 'react';
import type { RecentCheckInLocation } from '@/lib/tracking/aggregateRecentCheckInLocations';
import { recentLocationToFormState } from '@/lib/tracking/aggregateRecentCheckInLocations';
import { getDeviceGeolocation } from '@/lib/tracking/getDeviceGeolocation';
import type { CheckInLocationFormState } from '@/lib/tracking/checkInLocationTypes';
import type { CheckInLocationPreset } from '@/data/checkInLocationPresets';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';

type CheckInLocationFieldProps = {
  label: string;
  presets: CheckInLocationPreset[];
  value: CheckInLocationFormState | null;
  onChange: (value: CheckInLocationFormState | null) => void;
  customLocations?: RecentCheckInLocation[];
  presetLocations?: RecentCheckInLocation[];
  isLoadingRecentLocations?: boolean;
  /** 散步建議填地點；遊戲為選填 */
  recommended?: boolean;
};

const EMPTY_FORM: CheckInLocationFormState = {
  presetId: null,
  customName: '',
  latitude: null,
  longitude: null,
  recentKey: null,
};

function LocationChip({
  selected,
  icon,
  label,
  suffix,
  onClick,
}: {
  selected: boolean;
  icon: string;
  label: string;
  suffix?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-xl border px-3 py-2 text-left transition-all active:scale-[0.98] ${
        selected
          ? 'border-orange-300 bg-orange-50 text-orange-800 shadow-sm'
          : 'border-gray-200 bg-white text-gray-700 hover:border-orange-200'
      }`}
    >
      <span className="mr-1" aria-hidden>
        {icon}
      </span>
      <span className="text-[11px] font-bold">{label}</span>
      {suffix && (
        <span className="ml-1 text-[9px] font-normal text-gray-400">{suffix}</span>
      )}
    </button>
  );
}

export default function CheckInLocationField({
  label,
  presets,
  value,
  onChange,
  customLocations = [],
  presetLocations = [],
  isLoadingRecentLocations = false,
  recommended = false,
}: CheckInLocationFieldProps) {
  const [gpsBusy, setGpsBusy] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const geolocationAbortRef = useRef<AbortController | null>(null);
  const enabled = value != null;
  const form = value ?? EMPTY_FORM;
  const showCustomInput =
    form.presetId === 'custom' && !form.recentKey && enabled;

  const enableLocation = (next?: CheckInLocationFormState) => {
    onChange(next ?? { ...EMPTY_FORM });
  };

  const disableLocation = () => {
    onChange(null);
    setGpsError(null);
  };

  const handlePresetSelect = (presetId: string) => {
    if (!enabled) enableLocation();
    onChange({
      ...(value ?? EMPTY_FORM),
      presetId,
      customName: presetId === 'custom' ? form.customName : '',
      latitude: form.latitude,
      longitude: form.longitude,
      recentKey: null,
    });
  };

  const handleRecentSelect = (item: RecentCheckInLocation) => {
    setGpsError(null);
    onChange(recentLocationToFormState(item));
  };

  const handleUseCurrentLocation = async () => {
    geolocationAbortRef.current?.abort();
    const abortController = new AbortController();
    geolocationAbortRef.current = abortController;

    setGpsBusy(true);
    setGpsError(null);

    if (!enabled) {
      onChange({ ...(value ?? EMPTY_FORM) });
    }

    const base = value ?? { ...EMPTY_FORM };

    try {
      const position = await getDeviceGeolocation({
        signal: abortController.signal,
      });
      onChange({
        ...(value ?? base),
        latitude: position.latitude,
        longitude: position.longitude,
        recentKey: null,
      });
    } catch (error) {
      setGpsError(getErrorMessage(error, '無法取得定位，請檢查權限設定'));
    } finally {
      if (geolocationAbortRef.current === abortController) {
        geolocationAbortRef.current = null;
      }
      setGpsBusy(false);
    }
  };

  const handleCancelGeolocation = () => {
    geolocationAbortRef.current?.abort();
  };

  const hasGps =
    form.latitude != null &&
    form.longitude != null &&
    Number.isFinite(form.latitude);

  const hasSavedLocations =
    isLoadingRecentLocations ||
    customLocations.length > 0 ||
    presetLocations.length > 0;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-gray-700">
            {label}
            {recommended ? (
              <span className="ml-1 font-normal text-orange-600">（建議填寫）</span>
            ) : (
              <span className="ml-1 font-normal text-gray-400">（選填）</span>
            )}
          </p>
          <p className="mt-0.5 text-[10px] leading-relaxed text-gray-400">
            自訂地點於同帳號寵物與照護者間共用；定位僅儲存約 100 公尺精度
          </p>
        </div>
        {enabled ? (
          <button
            type="button"
            onClick={disableLocation}
            className="shrink-0 text-[10px] font-bold text-gray-500 hover:text-gray-700"
          >
            不標記
          </button>
        ) : (
          <button
            type="button"
            onClick={() => enableLocation()}
            className="shrink-0 text-[10px] font-bold text-orange-600 hover:text-orange-700"
          >
            新增地點
          </button>
        )}
      </div>

      {hasSavedLocations && (
        <div className="space-y-3">
          {isLoadingRecentLocations ? (
            <p className="text-[10px] text-gray-400">載入常用地點…</p>
          ) : (
            <>
              {customLocations.length > 0 && (
                <div className="space-y-2">
                  <div>
                    <p className="text-[10px] font-bold text-gray-500">常用自訂地點</p>
                    <p className="text-[9px] text-gray-400">
                      同帳號寵物共享 · 照護者亦可選用
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {customLocations.map((item) => (
                      <LocationChip
                        key={item.id}
                        selected={enabled && form.recentKey === item.id}
                        icon="✏️"
                        label={item.placeName}
                        suffix={item.useCount > 1 ? `×${item.useCount}` : undefined}
                        onClick={() => handleRecentSelect(item)}
                      />
                    ))}
                  </div>
                </div>
              )}

              {presetLocations.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[10px] font-bold text-gray-500">最近打卡地點</p>
                  <div className="flex flex-wrap gap-2">
                    {presetLocations.map((item) => (
                      <LocationChip
                        key={item.id}
                        selected={enabled && form.recentKey === item.id}
                        icon="🕐"
                        label={item.placeName}
                        suffix={item.useCount > 1 ? `×${item.useCount}` : undefined}
                        onClick={() => handleRecentSelect(item)}
                      />
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {enabled && (
        <>
          <div className="flex flex-wrap gap-2">
            {presets.map((preset) => {
              const selected = form.presetId === preset.id && !form.recentKey;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handlePresetSelect(preset.id)}
                  className={`rounded-xl border px-3 py-2 text-left transition-all active:scale-[0.98] ${
                    selected
                      ? 'border-orange-300 bg-orange-50 text-orange-800 shadow-sm'
                      : 'border-gray-200 bg-white text-gray-700 hover:border-orange-200'
                  }`}
                >
                  <span className="mr-1" aria-hidden>
                    {preset.icon}
                  </span>
                  <span className="text-[11px] font-bold">{preset.label}</span>
                </button>
              );
            })}
          </div>

          {showCustomInput && (
            <input
              type="text"
              value={form.customName}
              onChange={(e) =>
                onChange({
                  ...form,
                  customName: e.target.value,
                  recentKey: null,
                })
              }
              maxLength={60}
              placeholder="輸入地點名稱，例如：大安森林公園"
              className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-orange-400"
            />
          )}

          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/80 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleUseCurrentLocation()}
                disabled={gpsBusy}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-[11px] font-bold text-slate-700 shadow-sm hover:border-sky-300 hover:bg-sky-50 hover:text-sky-800 disabled:opacity-50"
              >
                {gpsBusy ? '定位中…' : '📍 附加目前位置座標'}
              </button>
              {gpsBusy && (
                <button
                  type="button"
                  onClick={handleCancelGeolocation}
                  className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-[11px] font-bold text-gray-600 hover:bg-gray-50"
                >
                  取消
                </button>
              )}
              {hasGps && !gpsBusy && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-1 text-[10px] font-medium text-emerald-800">
                  <span aria-hidden>✓</span>
                  已附加 GPS
                </span>
              )}
            </div>
            <p className="mt-2 text-[9px] leading-relaxed text-slate-500">
              {gpsBusy
                ? '最多等待約 16 秒；若無法定位請按取消，改選常用地點'
                : '定位僅附加座標，不會取代上方已選的地點名稱'}
            </p>
          </div>

          {gpsError && (
            <p role="alert" className="text-[10px] text-red-600">
              {gpsError}
            </p>
          )}
        </>
      )}
    </div>
  );
}
