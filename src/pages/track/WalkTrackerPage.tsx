import { useState } from 'react';
import LabeledSlider from '@/components/tracking/LabeledSlider';
import SegmentedControl from '@/components/tracking/SegmentedControl';
import SubmitSuccessToast from '@/components/tracking/SubmitSuccessToast';
import TrackPageShell from '@/components/tracking/TrackPageShell';
import TrackSubmitButton from '@/components/tracking/TrackSubmitButton';
import LoadingScreen from '@/components/ui/LoadingScreen';
import { WALK_MINUTES, WALK_SOCIAL_LEVELS } from '@/data/trackingFormOptions';
import { useTrackingPet } from '@/hooks/useTrackingPet';
import { saveDailyRecord } from '@/lib/tracking/saveDailyRecord';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';

type SocialId = (typeof WALK_SOCIAL_LEVELS)[number]['id'];

export default function WalkTrackerPage() {
  const { pet, isLoading, error, supabase } = useTrackingPet();
  const [minutes, setMinutes] = useState<number>(WALK_MINUTES.default);
  const [social, setSocial] = useState<SocialId | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const resetForm = () => {
    setMinutes(WALK_MINUTES.default);
    setSocial(null);
    setSubmitError(null);
    setSuccess(false);
  };

  const handleSubmit = async () => {
    if (!pet || !supabase || !social) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      await saveDailyRecord(supabase, pet.id, {
        category: 'ROUTINE',
        sub_category: 'WALK',
        value_numeric: minutes,
        emotion_tag: social,
      });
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
        />
      </TrackPageShell>
    );
  }

  return (
    <TrackPageShell title="散步紀錄" icon="🦮" petName={pet.name}>
      <div className="space-y-6 rounded-3xl bg-white p-5 shadow-sm">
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

        {submitError && (
          <p role="alert" className="text-center text-xs text-red-600">
            {submitError}
          </p>
        )}

        <TrackSubmitButton
          onClick={() => void handleSubmit()}
          disabled={!social}
          loading={isSubmitting}
        />
      </div>
    </TrackPageShell>
  );
}
