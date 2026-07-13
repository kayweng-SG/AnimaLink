import { useState } from 'react';
import MoodEmojiRow from '@/components/tracking/MoodEmojiRow';
import RecordTimePicker from '@/components/tracking/RecordTimePicker';
import SubmitSuccessToast from '@/components/tracking/SubmitSuccessToast';
import TrackPageShell from '@/components/tracking/TrackPageShell';
import TrackSubmitButton from '@/components/tracking/TrackSubmitButton';
import LoadingScreen from '@/components/ui/LoadingScreen';
import { WAKE_ENERGY_LEVELS } from '@/data/trackingFormOptions';
import { useRecordDateTime } from '@/hooks/useRecordDateTime';
import { useResetOnPetChange, useTrackingPet } from '@/hooks/useTrackingPet';
import { saveDailyRecord } from '@/lib/tracking/saveDailyRecord';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';

export default function WakeTrackerPage() {
  const { pet, selectPet, getNextPet, isLoading, error, supabase } = useTrackingPet();
  const recordTime = useRecordDateTime();
  const [energy, setEnergy] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const resetForm = () => {
    setEnergy(null);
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

  const handleSubmit = async () => {
    if (!pet || !supabase || energy == null || recordTime.validationError) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      await saveDailyRecord(
        supabase,
        pet.id,
        {
          category: 'ROUTINE',
          sub_category: 'WAKE',
          value_rating: energy,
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
      <TrackPageShell title="起床精神" icon="🌅">
        <p role="alert" className="text-center text-sm text-red-600">
          {error ?? '無法載入寵物資料'}
        </p>
      </TrackPageShell>
    );
  }

  if (success) {
    return (
      <TrackPageShell title="起床精神" icon="🌅" petName={pet.name}>
        <SubmitSuccessToast
          message="起床精神打卡完成！"
          petName={pet.name}
          onRecordAgain={resetForm}
          nextPet={getNextPet()}
          onCheckInNextPet={handleCheckInNextPet}
        />
      </TrackPageShell>
    );
  }

  return (
    <TrackPageShell title="起床精神" icon="🌅" petName={pet.name}>
      <div className="space-y-6 rounded-3xl bg-white p-5 shadow-sm">
        <RecordTimePicker
          value={recordTime.dateTimeLocal}
          onChange={recordTime.setDateTimeLocal}
          onResetToNow={recordTime.resetToNow}
          error={recordTime.validationError}
        />

        <MoodEmojiRow
          label="起床時的精神狀態？"
          items={WAKE_ENERGY_LEVELS}
          value={energy}
          onChange={setEnergy}
        />

        {submitError && (
          <p role="alert" className="text-center text-xs text-red-600">
            {submitError}
          </p>
        )}

        <TrackSubmitButton
          onClick={() => void handleSubmit()}
          disabled={energy == null || !!recordTime.validationError}
          loading={isSubmitting}
        />
      </div>
    </TrackPageShell>
  );
}
