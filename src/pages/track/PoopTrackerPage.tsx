import { useState } from 'react';
import PoopFormFieldsEditor from '@/components/tracking/PoopFormFieldsEditor';
import RecordTimePicker from '@/components/tracking/RecordTimePicker';
import SubmitSuccessToast from '@/components/tracking/SubmitSuccessToast';
import TrackPageShell from '@/components/tracking/TrackPageShell';
import TrackSubmitButton from '@/components/tracking/TrackSubmitButton';
import LoadingScreen from '@/components/ui/LoadingScreen';
import { useRecordDateTime } from '@/hooks/useRecordDateTime';
import { useResetOnPetChange, useTrackingPet } from '@/hooks/useTrackingPet';
import {
  EMPTY_POOP_FORM,
  getPoopMissingFieldLabels,
  isPoopFormComplete,
  poopAmountIdToNumeric,
  type PoopFormFields,
} from '@/lib/tracking/poopFormState';
import { saveDailyRecord } from '@/lib/tracking/saveDailyRecord';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';

export default function PoopTrackerPage() {
  const { pet, selectPet, getNextPet, isLoading, error, supabase } = useTrackingPet();
  const recordTime = useRecordDateTime();
  const [fields, setFields] = useState<PoopFormFields>(EMPTY_POOP_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const missingLabels = getPoopMissingFieldLabels(fields);
  const canSubmit = isPoopFormComplete(fields) && !recordTime.validationError;

  const resetForm = () => {
    setFields(EMPTY_POOP_FORM);
    setSubmitError(null);
    setSuccess(false);
    recordTime.resetToNow();
  };

  useResetOnPetChange(pet?.id, resetForm);

  const handleCheckInNextPet = () => {
    const nextPet = getNextPet();
    if (!nextPet) return;
    selectPet(nextPet.id);
    resetForm();
  };

  const handleFieldChange = (patch: Partial<PoopFormFields>) => {
    setFields((prev) => ({ ...prev, ...patch }));
    setSubmitError(null);
  };

  const handleSubmit = async () => {
    if (
      !pet ||
      !supabase ||
      !canSubmit ||
      fields.shape == null ||
      !fields.color ||
      !fields.amount ||
      !fields.mood ||
      recordTime.validationError
    ) {
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      await saveDailyRecord(
        supabase,
        pet.id,
        {
          category: 'PHYSIO',
          sub_category: 'POOP',
          value_rating: fields.shape,
          value_numeric: poopAmountIdToNumeric(fields.amount),
          visual_tag: fields.color,
          emotion_tag: fields.mood,
        },
        { observedAt: recordTime.toObservedAtIso() },
      );
      setSuccess(true);
    } catch (err) {
      setSubmitError(getErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) return <LoadingScreen />;

  if (error || !pet) {
    return (
      <TrackPageShell title="便便打卡" icon="💩">
        <p role="alert" className="text-center text-sm text-red-600">
          {error ?? '無法載入寵物資料'}
        </p>
      </TrackPageShell>
    );
  }

  if (success) {
    return (
      <TrackPageShell title="便便打卡" icon="💩" petName={pet.name}>
        <SubmitSuccessToast
          message="便便打卡完成！"
          petName={pet.name}
          onRecordAgain={resetForm}
          nextPet={getNextPet()}
          onCheckInNextPet={handleCheckInNextPet}
        />
      </TrackPageShell>
    );
  }

  return (
    <TrackPageShell title="便便打卡" icon="💩" petName={pet.name}>
      <div className="space-y-6 rounded-3xl bg-white p-5 shadow-sm">
        <RecordTimePicker
          value={recordTime.dateTimeLocal}
          onChange={recordTime.setDateTimeLocal}
          onResetToNow={recordTime.resetToNow}
          error={recordTime.validationError}
        />

        <PoopFormFieldsEditor fields={fields} onChange={handleFieldChange} />

        {submitError && (
          <p role="alert" className="text-center text-xs text-red-600">
            {submitError}
          </p>
        )}

        <TrackSubmitButton
          onClick={() => void handleSubmit()}
          disabled={!canSubmit}
          loading={isSubmitting}
          hint={
            missingLabels.length > 0
              ? `還需選擇：${missingLabels.join('、')}`
              : undefined
          }
        />
      </div>
    </TrackPageShell>
  );
}
