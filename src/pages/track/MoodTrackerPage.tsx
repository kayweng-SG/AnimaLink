import { useState } from 'react';
import MoodEmojiRow from '@/components/tracking/MoodEmojiRow';
import SegmentedControl from '@/components/tracking/SegmentedControl';
import SubmitSuccessToast from '@/components/tracking/SubmitSuccessToast';
import TrackPageShell from '@/components/tracking/TrackPageShell';
import TrackSubmitButton from '@/components/tracking/TrackSubmitButton';
import LoadingScreen from '@/components/ui/LoadingScreen';
import { MOOD_CONTEXT_TAGS, MOOD_LEVELS } from '@/data/trackingFormOptions';
import { useTrackingPet } from '@/hooks/useTrackingPet';
import { saveDailyRecord } from '@/lib/tracking/saveDailyRecord';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';

type ContextId = (typeof MOOD_CONTEXT_TAGS)[number]['id'];

export default function MoodTrackerPage() {
  const { pet, isLoading, error, supabase } = useTrackingPet();
  const [mood, setMood] = useState<number | null>(null);
  const [context, setContext] = useState<ContextId | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const resetForm = () => {
    setMood(null);
    setContext(null);
    setSubmitError(null);
    setSuccess(false);
  };

  const handleSubmit = async () => {
    if (!pet || !supabase || mood == null || !context) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      await saveDailyRecord(supabase, pet.id, {
        category: 'EMOTION',
        sub_category: 'MOOD',
        value_rating: mood,
        emotion_tag: context,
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
      <TrackPageShell title="今日心情" icon="😊">
        <p role="alert" className="text-center text-sm text-red-600">
          {error ?? '無法載入寵物資料'}
        </p>
      </TrackPageShell>
    );
  }

  if (success) {
    return (
      <TrackPageShell title="今日心情" icon="😊" petName={pet.name}>
        <SubmitSuccessToast
          message="心情紀錄完成！"
          petName={pet.name}
          onRecordAgain={resetForm}
        />
      </TrackPageShell>
    );
  }

  return (
    <TrackPageShell title="今日心情" icon="😊" petName={pet.name}>
      <div className="space-y-6 rounded-3xl bg-white p-5 shadow-sm">
        <MoodEmojiRow
          label="整體心情如何？"
          items={MOOD_LEVELS}
          value={mood}
          onChange={setMood}
        />

        <SegmentedControl
          label="情境標籤（可幫助找出壓力源）"
          options={MOOD_CONTEXT_TAGS.map((t) => ({
            id: t.id,
            label: t.label,
            icon: t.icon,
          }))}
          value={context}
          onChange={setContext}
          layout="grid"
        />

        {submitError && (
          <p role="alert" className="text-center text-xs text-red-600">
            {submitError}
          </p>
        )}

        <TrackSubmitButton
          onClick={() => void handleSubmit()}
          disabled={mood == null || !context}
          loading={isSubmitting}
        />
      </div>
    </TrackPageShell>
  );
}
