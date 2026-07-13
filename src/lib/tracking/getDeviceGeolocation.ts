export type DeviceGeolocationResult = {
  latitude: number;
  longitude: number;
  accuracy?: number;
};

export type GetDeviceGeolocationOptions = {
  signal?: AbortSignal;
};

/** 整體最長等待（部分瀏覽器會忽略子 timeout，需硬截止） */
const TOTAL_TIMEOUT_MS = 16_000;
const CACHE_ATTEMPT_TIMEOUT_MS = 4_000;
const FRESH_ATTEMPT_TIMEOUT_MS = 8_000;

export function describeGeolocationError(error: GeolocationPositionError): string {
  switch (error.code) {
    case error.PERMISSION_DENIED:
      return '定位權限未開啟，請在瀏覽器或系統設定中允許位置存取';
    case error.POSITION_UNAVAILABLE:
      return '目前無法取得位置，請移至戶外或改選最近／預設地點';
    case error.TIMEOUT:
      return '定位逾時，請確認 GPS 或網路訊號，或改選最近地點';
    default:
      return '無法取得定位，請改選最近地點或預設選項';
  }
}

function toResult(position: GeolocationPosition): DeviceGeolocationResult {
  return {
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
    accuracy: position.coords.accuracy,
  };
}

type GeolocationLike = Pick<Geolocation, 'getCurrentPosition' | 'clearWatch' | 'watchPosition'>;

function readNavigatorGeolocation(): GeolocationLike | null {
  if (typeof navigator === 'undefined' || !navigator.geolocation) return null;
  return navigator.geolocation;
}

/**
 * 三段式定位：快取 → 即時讀取 → watch；全程有硬逾時與可取消。
 */
export function getDeviceGeolocation(
  options?: GetDeviceGeolocationOptions,
): Promise<DeviceGeolocationResult> {
  return new Promise((resolve, reject) => {
    const geolocation = readNavigatorGeolocation();
    if (!geolocation) {
      reject(new Error('此裝置不支援定位'));
      return;
    }

    if (typeof window !== 'undefined' && !window.isSecureContext) {
      reject(new Error('定位需在 HTTPS 或 localhost 環境下使用'));
      return;
    }

    let settled = false;
    let watchId: number | null = null;
    let overallTimerId: ReturnType<typeof setTimeout> | null = null;

    const cleanup = () => {
      if (watchId != null) {
        geolocation.clearWatch(watchId);
        watchId = null;
      }
      if (overallTimerId != null) {
        clearTimeout(overallTimerId);
        overallTimerId = null;
      }
      options?.signal?.removeEventListener('abort', onAbort);
    };

    const finishSuccess = (position: GeolocationPosition) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(toResult(position));
    };

    const finishError = (message: string) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error(message));
    };

    const onAbort = () => {
      finishError('已取消定位');
    };

    options?.signal?.addEventListener('abort', onAbort, { once: true });
    if (options?.signal?.aborted) {
      onAbort();
      return;
    }

    overallTimerId = setTimeout(() => {
      finishError('定位逾時，可改用常用地點或手動輸入');
    }, TOTAL_TIMEOUT_MS);

    const startWatch = () => {
      if (settled) return;
      watchId = geolocation.watchPosition(
        finishSuccess,
        (error) => {
          if (error.code === error.PERMISSION_DENIED) {
            finishError(describeGeolocationError(error));
          }
        },
        { enableHighAccuracy: false, maximumAge: 60_000 },
      );
    };

    const tryFreshPosition = () => {
      if (settled) return;
      geolocation.getCurrentPosition(
        finishSuccess,
        (error) => {
          if (settled) return;
          if (error.code === error.PERMISSION_DENIED) {
            finishError(describeGeolocationError(error));
            return;
          }
          startWatch();
        },
        {
          enableHighAccuracy: false,
          maximumAge: 0,
          timeout: FRESH_ATTEMPT_TIMEOUT_MS,
        },
      );
    };

    geolocation.getCurrentPosition(
      finishSuccess,
      (error) => {
        if (settled) return;
        if (error.code === error.PERMISSION_DENIED) {
          finishError(describeGeolocationError(error));
          return;
        }
        tryFreshPosition();
      },
      {
        enableHighAccuracy: false,
        maximumAge: Number.POSITIVE_INFINITY,
        timeout: CACHE_ATTEMPT_TIMEOUT_MS,
      },
    );
  });
}
