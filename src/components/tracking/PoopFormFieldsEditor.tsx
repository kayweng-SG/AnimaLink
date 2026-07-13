import ColorDotSelector from '@/components/tracking/ColorDotSelector';
import IconGridSelector from '@/components/tracking/IconGridSelector';
import PoopMoodSelector from '@/components/tracking/PoopMoodSelector';
import SegmentedControl from '@/components/tracking/SegmentedControl';
import {
  POOP_AMOUNTS,
  POOP_COLORS,
  POOP_SHAPES,
} from '@/data/trackingFormOptions';
import type { PoopAmountId, PoopFormFields, PoopMoodId } from '@/lib/tracking/poopFormState';

type PoopFormFieldsEditorProps = {
  fields: PoopFormFields;
  onChange: (patch: Partial<PoopFormFields>) => void;
  compact?: boolean;
};

export default function PoopFormFieldsEditor({
  fields,
  onChange,
  compact = false,
}: PoopFormFieldsEditorProps) {
  const gap = compact ? 'space-y-4' : 'space-y-6';

  return (
    <div className={gap}>
      <IconGridSelector
        label="1. 形狀是哪一種？"
        items={POOP_SHAPES}
        value={fields.shape}
        onChange={(id) => onChange({ shape: Number(id) })}
      />

      <ColorDotSelector
        label="2. 顏色看起來像？"
        options={POOP_COLORS}
        value={fields.color}
        onChange={(color) => onChange({ color })}
      />

      <div className="space-y-4">
        <SegmentedControl
          label="3. 份量多少？"
          options={POOP_AMOUNTS.map((a) => ({ id: a.id, label: a.label }))}
          value={fields.amount}
          onChange={(id: PoopAmountId) => onChange({ amount: id })}
        />
        <PoopMoodSelector
          value={fields.mood}
          onChange={(id: PoopMoodId) => onChange({ mood: id })}
          compact={compact}
        />
      </div>
    </div>
  );
}
