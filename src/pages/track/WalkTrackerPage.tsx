import { useState } from 'react';
import CheckInLocationField from '@/components/tracking/CheckInLocationField';
import LabeledSlider from '@/components/tracking/LabeledSlider';
import RecordTimePicker from '@/components/tracking/RecordTimePicker';
import SegmentedControl from '@/components/tracking/SegmentedControl';
import SubmitSuccessToast from '@/components/tracking/SubmitSuccessToast';
import TrackPageShell from '@/components/tracking/TrackPageShell';
import TrackSubmitButton from '@/components/tracking/TrackSubmitButton';
import LoadingScreen from '@/components/ui/LoadingScreen';
import {
  getLocationPresetLabel,
  WALK_LOCATION_PRESETS,
} from '@/data/checkInLocationPresets';
import { WALK_MINUTES, WALK_SOCIAL_LEVELS } from '@/data/trackingFormOptions';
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

type SocialId = (typeof WALK_SOCIAL_LEVELS)[number]['id'];

export default function WalkTrackerPage() {
  const { pet, selectPet, getNextPet, isLoading, error, supabase } = useTrackingPet();
  const { customLocations, presetLocations, isLoadingRecentLocations } =
    useRecentCheckInLocations(supabase, pet?.id);
  const recordTime = useRecordDateTime();
  const [minutes, setMinutes] = useState<number>(WALK_MINUTES.default);
  const [social, setSocial] = useState<SocialId | null>(null);
  const [location, setLocation] = useState<CheckInLocationFormState | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const resetForm = () => {
    setMinutes(WALK_MINUTES.default);
    setSocial(null);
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
    if (!pet || !supabase || !social || recordTime.validationError) return;
    if (!isCheckInLocationFormReady(location)) return;

    setIsSubmitting(true);
    setSubmitError(null);

    const locationPayload = buildCheckInLocationPayload(location, (id) =>
      getLocationPresetLabel(WALK_LOCATION_PRESETS, id),
    );
    const valueJson = buildValueJsonWithLocation(locationPayload);

    try {
      await saveDailyRecord(
        supabase,
        pet.id,
        {
          category: 'ROUTINE',
          sub_category: 'WALK',
          value_numeric: minutes,
          emotion_tag: social,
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
      <TrackPageShell title="散步紀錄" icon="🦮">
        <p role="alert" className="text-center text-sm text-red-600">
          {error ?? '無法載入寵物資料'}
        </p>
      </TrackPageShell>
    );
  }

  if (success) {
    return (
      <TrackPageShell title="散步紀錄" icon="🦮" petName={pet.name}>
        <SubmitSuccessToast
          message="散步紀錄完成！"
          petName={pet.name}
          onRecordAgain={resetForm}
          nextPet={getNextPet()}
          onCheckInNextPet={handleCheckInNextPet}
        />
      </TrackPageShell>
    );
  }

  return (
    <TrackPageShell title="散步紀錄" icon="🦮" petName={pet.name}>
      <div className="space-y-6 rounded-3xl bg-white p-5 shadow-sm">
        <RecordTimePicker
          value={recordTime.dateTimeLocal}
          onChange={recordTime.setDateTimeLocal}
          onResetToNow={recordTime.resetToNow}
          error={recordTime.validationError}
        />

        <LabeledSlider
          label="散步時長"
          value={minutes}
          min={WALK_MINUTES.min}
          max={WALK_MINUTES.max}
          step={WALK_MINUTES.step}
          unit=" 分鐘"
          onChange={setMinutes}
        />

        <SegmentedControl
          label="社交程度"
          options={WALK_SOCIAL_LEVELS.map((s) => ({
            id: s.id,
            label: s.label,
            icon: s.icon,
          }))}
          value={social}
          onChange={setSocial}
        />

        <CheckInLocationField
          label="散步地點"
          presets={WALK_LOCATION_PRESETS}
          value={location}
          onChange={setLocation}
          customLocations={customLocations}
          presetLocations={presetLocations}
          isLoadingRecentLocations={isLoadingRecentLocations}
          recommended
        />

        {submitError && (
          <p role="alert" className="text-center text-xs text-red-600">
            {submitError}
          </p>
        )}

        <TrackSubmitButton
          onClick={() => void handleSubmit()}
          disabled={
            !social ||
            !!recordTime.validationError ||
            !isCheckInLocationFormReady(location)
          }
          loading={isSubmitting}
        />
      </div>
    </TrackPageShell>
  );
}
