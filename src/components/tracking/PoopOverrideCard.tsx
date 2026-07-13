import { useState } from 'react';
import PoopFormFieldsEditor from '@/components/tracking/PoopFormFieldsEditor';
import { useAuth } from '@/hooks/useAuth';
import { applyBehaviorOverride } from '@/lib/behavior/applyBehaviorOverride';
import { AnalyticsEvents } from '@/lib/analyticsEvents';
import { trackEvent } from '@/lib/analytics';
import {
  getPoopMissingFieldLabels,
  isPoopFormComplete,
  poopAmountIdToNumeric,
  poopFormFromRecord,
  type PoopFormFields,
} from '@/lib/tracking/poopFormState';
import { formatRecordTimeDisplay } from '@/lib/tracking/recordDateTime';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import type { DailyBehaviorRecordRow } from '@/types/database';

type PoopOverrideCardProps = {
  record: DailyBehaviorRecordRow;
  petId: string;
  onUpdated: () => void;
};

export default function PoopOverrideCard({
  record,
  petId,
  onUpdated,
}: PoopOverrideCardProps) {
  const { user, supabase } = useAuth();
  const [fields, setFields] = useState<PoopFormFields>(() =>
    poopFormFromRecord(record),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const missing = getPoopMissingFieldLabels(fields);
  const canConfirm = isPoopFormComplete(fields);

  const handleChange = (patch: Partial<PoopFormFields>) => {
    setFields((prev) => ({ ...prev, ...patch }));
    setError(null);
  };

  const handleConfirm = async () => {
    if (!supabase || !user || !canConfirm || fields.shape == null || !fields.color || !fields.amount || !fields.mood) {
      return;
    }

    setBusy(true);
    setError(null);

    try {
      await applyBehaviorOverride(supabase, {
        observationId: record.id,
        petId,
        userId: user.id,
        overrideReason: '飼主人工確認便便紀錄',
        overrideRating: fields.shape,
        overrideNumeric: poopAmountIdToNumeric(fields.amount),
        overrideVisualTag: fields.color,
        overrideEmotionTag: fields.mood,
      });

      trackEvent(AnalyticsEvents.BEHAVIOR_OVERRIDE_APPLIED, {
        pet_id: petId,
        sub_category: 'POOP',
      });

      onUpdated();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="rounded-xl border border-orange-100 bg-orange-50/30 p-3">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-gray-800">💩 便便 · Data Override</p>
          <p className="text-[10px] text-gray-500">
            {formatRecordTimeDisplay(record.record_time)} · 請確認或調整後再送出
          </p>
        </div>
      </div>

      <PoopFormFieldsEditor fields={fields} onChange={handleChange} compact />

      {error && (
        <p role="alert" className="mt-3 text-xs text-red-600">
          {error}
        </p>
      )}

      <button
        type="button"
        disabled={busy || !canConfirm}
        onClick={() => void handleConfirm()}
        className="mt-4 w-full rounded-xl bg-orange-500 py-2.5 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? '處理中…' : '人工確認此筆便便紀錄'}
      </button>

      {!canConfirm && (
        <p className="mt-2 text-center text-[10px] text-gray-500">
          還需選擇：{missing.join('、')}
        </p>
      )}
    </li>
  );
}
