import { useState } from 'react';
import ColorDotSelector from '@/components/tracking/ColorDotSelector';
import IconGridSelector from '@/components/tracking/IconGridSelector';
import SegmentedControl from '@/components/tracking/SegmentedControl';
import SubmitSuccessToast from '@/components/tracking/SubmitSuccessToast';
import TrackPageShell from '@/components/tracking/TrackPageShell';
import TrackSubmitButton from '@/components/tracking/TrackSubmitButton';
import LoadingScreen from '@/components/ui/LoadingScreen';
import {
  POOP_AMOUNTS,
  POOP_COLORS,
  POOP_MOODS,
  POOP_SHAPES,
} from '@/data/trackingFormOptions';
import { useTrackingPet } from '@/hooks/useTrackingPet';
import { saveDailyRecord } from '@/lib/tracking/saveDailyRecord';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';

type AmountId = (typeof POOP_AMOUNTS)[number]['id'];
type MoodId = (typeof POOP_MOODS)[number]['id'];

export default function PoopTrackerPage() {
  const { pet, isLoading, error, supabase } = useTrackingPet();
  const [shape, setShape] = useState<number | null>(null);
  const [color, setColor] = useState<string | null>(null);
  const [amount, setAmount] = useState<AmountId | null>(null);
  const [mood, setMood] = useState<MoodId | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const resetForm = () => {
    setShape(null);
    setColor(null);
    setAmount(null);
    setMood(null);
    setSubmitError(null);
    setSuccess(false);
  };

  const handleSubmit = async () => {
    if (!pet || !supabase || shape == null || !color || !amount || !mood) return;

    const amountValue = POOP_AMOUNTS.find((a) => a.id === amount)?.value ?? 2;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      await saveDailyRecord(supabase, pet.id, {
        category: 'PHYSIO',
        sub_category: 'POOP',
        value_rating: shape,
        value_numeric: amountValue,
        visual_tag: color,
        emotion_tag: mood,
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
        />
      </TrackPageShell>
    );
  }

  const canSubmit = shape != null && color != null && amount != null && mood != null;

  return (
    <TrackPageShell title="便便打卡" icon="💩" petName={pet.name}>
      <div className="space-y-6 rounded-3xl bg-white p-5 shadow-sm">
        <IconGridSelector
          label="1. 形狀是哪一種？"
          items={POOP_SHAPES}
          value={shape}
          onChange={(id) => setShape(Number(id))}
        />

        <ColorDotSelector
          label="2. 顏色看起來像？"
          options={POOP_COLORS}
          value={color}
          onChange={setColor}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SegmentedControl
            label="3. 份量多少？"
            options={POOP_AMOUNTS.map((a) => ({ id: a.id, label: a.label }))}
            value={amount}
            onChange={setAmount}
          />
          <SegmentedControl
            label="4. 排便狀態？"
            options={POOP_MOODS.map((m) => ({
              id: m.id,
              label: m.label,
              icon: m.icon,
            }))}
            value={mood}
            onChange={setMood}
            layout="grid"
          />
        </div>

        {submitError && (
          <p role="alert" className="text-center text-xs text-red-600">
            {submitError}
          </p>
        )}

        <TrackSubmitButton
          onClick={() => void handleSubmit()}
          disabled={!canSubmit}
          loading={isSubmitting}
        />
      </div>
    </TrackPageShell>
  );
}
