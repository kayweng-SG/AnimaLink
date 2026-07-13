import { useState } from 'react';
import CheckInLocationField from '@/components/tracking/CheckInLocationField';
import LabeledSlider from '@/components/tracking/LabeledSlider';
import MoodEmojiRow from '@/components/tracking/MoodEmojiRow';
import RecordTimePicker from '@/components/tracking/RecordTimePicker';
import SubmitSuccessToast from '@/components/tracking/SubmitSuccessToast';
import TrackPageShell from '@/components/tracking/TrackPageShell';
import TrackSubmitButton from '@/components/tracking/TrackSubmitButton';
import LoadingScreen from '@/components/ui/LoadingScreen';
import {
  getLocationPresetLabel,
  PLAY_LOCATION_PRESETS,
} from '@/data/checkInLocationPresets';
import {
  PLAY_INTENSITY_LEVELS,
  PLAY_MINUTES,
  PLAY_RELEASE_LEVELS,
} from '@/data/trackingFormOptions';
import { useRecordDateTime } from '@/hooks/useRecordDateTime';
import { useRecentCheckInLocations } from '@/hooks/useRecentCheckInLocations';
import { useResetOnPetChange, useTrackingPet } from '@/hooks/useTrackingPet';
import {
  buildCheckInLocationPayload,
  buildValueJsonWithLocation,
  isCheckInLocationFormReady,
  type CheckInLocationFormState,
} from '@/lib/tracking/checkInLocationTypes';
import { saveDailyRecord } from '@/lib/tracking/saveDailyRecord';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';

export default function PlayTrackerPage() {
  const { pet, selectPet, getNextPet, isLoading, error, supabase } = useTrackingPet();
  const { customLocations, presetLocations, isLoadingRecentLocations } =
    useRecentCheckInLocations(supabase, pet?.id);
  const recordTime = useRecordDateTime();
  const [minutes, setMinutes] = useState<number>(PLAY_MINUTES.default);
  const [intensity, setIntensity] = useState<number | null>(null);
  const [releaseLevel, setReleaseLevel] = useState<number | null>(null);
  const [location, setLocation] = useState<CheckInLocationFormState | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const resetForm = () => {
    setMinutes(PLAY_MINUTES.default);
    setIntensity(null);
    setReleaseLevel(null);
    setLocation(null);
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
    if (
      !pet ||
      !supabase ||
      intensity == null ||
      releaseLevel == null ||
      recordTime.validationError ||
      !isCheckInLocationFormReady(location)
    ) {
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    const locationPayload = buildCheckInLocationPayload(location, (id) =>
      getLocationPresetLabel(PLAY_LOCATION_PRESETS, id),
    );
    const valueJson = buildValueJsonWithLocation(locationPayload);

    try {
      await saveDailyRecord(
        supabase,
        pet.id,
        {
          category: 'ROUTINE',
          sub_category: 'PLAY',
          value_numeric: minutes,
          value_rating: intensity,
          emotion_tag: `release:${releaseLevel}`,
          ...(valueJson ? { value_json: valueJson } : {}),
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
      <TrackPageShell title="遊戲釋放" icon="🎾">
        <p role="alert" className="text-center text-sm text-red-600">
          {error ?? '無法載入寵物資料'}
        </p>
      </TrackPageShell>
    );
  }

  if (success) {
    return (
      <TrackPageShell title="遊戲釋放" icon="🎾" petName={pet.name}>
        <SubmitSuccessToast
          message="遊戲釋放紀錄完成！"
          petName={pet.name}
          onRecordAgain={resetForm}
          nextPet={getNextPet()}
          onCheckInNextPet={handleCheckInNextPet}
        />
      </TrackPageShell>
    );
  }

  return (
    <TrackPageShell title="遊戲釋放" icon="🎾" petName={pet.name}>
      <div className="space-y-6 rounded-3xl bg-white p-5 shadow-sm">
        <RecordTimePicker
          value={recordTime.dateTimeLocal}
          onChange={recordTime.setDateTimeLocal}
          onResetToNow={recordTime.resetToNow}
          error={recordTime.validationError}
        />

        <LabeledSlider
          label="遊戲時長"
          value={minutes}
          min={PLAY_MINUTES.min}
          max={PLAY_MINUTES.max}
          step={PLAY_MINUTES.step}
          unit=" 分鐘"
          onChange={setMinutes}
        />

        <MoodEmojiRow
          label="互動激烈程度？"
          items={PLAY_INTENSITY_LEVELS}
          value={intensity}
          onChange={setIntensity}
        />

        <MoodEmojiRow
          label="今天的遊戲釋放程度？"
          items={PLAY_RELEASE_LEVELS}
          value={releaseLevel}
          onChange={setReleaseLevel}
        />

        <CheckInLocationField
          label="遊戲地點"
          presets={PLAY_LOCATION_PRESETS}
          value={location}
          onChange={setLocation}
          customLocations={customLocations}
          presetLocations={presetLocations}
          isLoadingRecentLocations={isLoadingRecentLocations}
        />

        {submitError && (
          <p role="alert" className="text-center text-xs text-red-600">
            {submitError}
          </p>
        )}

        <TrackSubmitButton
          onClick={() => void handleSubmit()}
          disabled={
            intensity == null ||
            releaseLevel == null ||
            !!recordTime.validationError ||
            !isCheckInLocationFormReady(location)
          }
          loading={isSubmitting}
        />
      </div>
    </TrackPageShell>
  );
}
