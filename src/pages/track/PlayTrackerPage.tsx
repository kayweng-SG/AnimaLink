import { useState } from 'react';
import MoodEmojiRow from '@/components/tracking/MoodEmojiRow';
import SubmitSuccessToast from '@/components/tracking/SubmitSuccessToast';
import TrackPageShell from '@/components/tracking/TrackPageShell';
import TrackSubmitButton from '@/components/tracking/TrackSubmitButton';
import LoadingScreen from '@/components/ui/LoadingScreen';
import { PLAY_RELEASE_LEVELS } from '@/data/trackingFormOptions';
import { useTrackingPet } from '@/hooks/useTrackingPet';
import { saveDailyRecord } from '@/lib/tracking/saveDailyRecord';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';

export default function PlayTrackerPage() {
  const { pet, isLoading, error, supabase } = useTrackingPet();
  const [releaseLevel, setReleaseLevel] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const resetForm = () => {
    setReleaseLevel(null);
    setSubmitError(null);
    setSuccess(false);
  };

  const handleSubmit = async () => {
    if (!pet || !supabase || releaseLevel == null) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      await saveDailyRecord(supabase, pet.id, {
        category: 'ROUTINE',
        sub_category: 'PLAY',
        value_rating: releaseLevel,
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
        />
      </TrackPageShell>
    );
  }

  return (
    <TrackPageShell title="遊戲釋放" icon="🎾" petName={pet.name}>
      <div className="space-y-6 rounded-3xl bg-white p-5 shadow-sm">
        <MoodEmojiRow
          label="今天的遊戲釋放程度？"
          items={PLAY_RELEASE_LEVELS}
          value={releaseLevel}
          onChange={setReleaseLevel}
        />

        {submitError && (
          <p role="alert" className="text-center text-xs text-red-600">
            {submitError}
          </p>
        )}

        <TrackSubmitButton
          onClick={() => void handleSubmit()}
          disabled={releaseLevel == null}
          loading={isSubmitting}
        />
      </div>
    </TrackPageShell>
  );
}
