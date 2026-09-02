import { CAREGIVER_TITLE_PRESETS } from '@/data/caregiverTitleOptions';
import { formatCaregiverTitleLabel } from '@/lib/pets/formatCaregiverTitle';

type CaregiverTitleFieldProps = {
  value: string;
  petName: string;
  onChange: (value: string) => void;
  required?: boolean;
};

export default function CaregiverTitleField({
  value,
  petName,
  onChange,
  required = false,
}: CaregiverTitleFieldProps) {
  const preview = formatCaregiverTitleLabel(petName, value);

  return (
    <div>
      <label className="mb-1 block text-xs font-bold text-gray-500">
        主人稱謂
        {required && <span className="text-red-500"> *</span>}
      </label>
      <p className="mb-2 text-[10px] leading-relaxed text-gray-400">
        設定你在這隻寵物身邊的角色，例如媽媽、姊姊
        {required ? '' : '（選填）'}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {CAREGIVER_TITLE_PRESETS.map((preset) => {
          const selected = value === preset;
          return (
            <button
              key={preset}
              type="button"
              onClick={() => onChange(selected ? '' : preset)}
              className={`rounded-full px-3 py-1.5 text-xs font-bold transition-all ${
                selected
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'border border-orange-100 bg-orange-50/50 text-gray-600 hover:border-orange-200'
              }`}
            >
              {preset}
            </button>
          );
        })}
      </div>
      <input
        type="text"
        required={required}
        maxLength={8}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="或自訂稱謂，例如：乾媽"
        className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-orange-500"
      />
      {preview ? (
        <p className="mt-2 text-[11px] text-orange-600">
          預覽：<span className="font-bold">{preview}</span>
        </p>
      ) : null}
    </div>
  );
}
