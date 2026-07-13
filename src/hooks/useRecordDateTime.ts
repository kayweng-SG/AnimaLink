import { useCallback, useMemo, useState } from 'react';
import {
  parseDateTimeLocalValue,
  toDateTimeLocalValue,
  validateRecordDateTimeLocal,
} from '@/lib/tracking/recordDateTime';

export function useRecordDateTime() {
  const [dateTimeLocal, setDateTimeLocal] = useState(() =>
    toDateTimeLocalValue(new Date()),
  );

  const resetToNow = useCallback(() => {
    setDateTimeLocal(toDateTimeLocalValue(new Date()));
  }, []);

  const validationError = useMemo(
    () => validateRecordDateTimeLocal(dateTimeLocal),
    [dateTimeLocal],
  );

  const toObservedAtIso = useCallback(() => {
    return parseDateTimeLocalValue(dateTimeLocal).toISOString();
  }, [dateTimeLocal]);

  return {
    dateTimeLocal,
    setDateTimeLocal,
    resetToNow,
    validationError,
    toObservedAtIso,
  };
}
