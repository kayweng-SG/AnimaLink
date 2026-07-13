import { FormEvent, useState } from 'react';
import BreedCombobox from '@/components/pets/BreedCombobox';
import CaregiverTitleField from '@/components/pets/CaregiverTitleField';
import type { BreedOptionId } from '@/data/breedOptions';
import type { PetProfileUpdateInput } from '@/lib/petProfile/petProfileService';
import { validatePetProfileInput } from '@/lib/petProfile/petProfileService';

export type AddPetFormValues = {
  name: string;
  breedId: BreedOptionId | '';
  breedLabel: string;
  birthDate: string;
  currentWeight: string;
  gender: '' | 'MALE' | 'FEMALE';
  isNeutered: boolean;
  caregiverTitle: string;
};

const EMPTY_FORM: AddPetFormValues = {
  name: '',
  breedId: '',
  breedLabel: '',
  birthDate: '',
  currentWeight: '',
  gender: '',
  isNeutered: false,
  caregiverTitle: '',
};

type AddPetFormProps = {
  onSubmit: (input: PetProfileUpdateInput) => Promise<void>;
  submitLabel?: string;
  compact?: boolean;
};

export function toPetProfileInput(values: AddPetFormValues): PetProfileUpdateInput {
  return {
    name: values.name,
    breedId: values.breedId,
    breedLabel: values.breedLabel,
    birthDate: values.birthDate,
    currentWeight: parseFloat(values.currentWeight),
    gender: values.gender as 'MALE' | 'FEMALE',
    isNeutered: values.isNeutered,
    caregiverTitle: values.caregiverTitle,
  };
}

export default function AddPetForm({
  onSubmit,
  submitLabel = '新增寵物',
  compact = false,
}: AddPetFormProps) {
  const [form, setForm] = useState<AddPetFormValues>(EMPTY_FORM);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setSuccess(false);

    const input = toPetProfileInput(form);
    const validationError = validatePetProfileInput(input);
    if (validationError) {
      setError(validationError);
      setBusy(false);
      return;
    }

    try {
      await onSubmit(input);
      setForm(EMPTY_FORM);
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : '新增失敗');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className={`space-y-4 rounded-2xl border border-orange-100 bg-white/90 shadow-sm ${
        compact ? 'p-4' : 'p-5'
      }`}
    >
      {!compact && (
        <div>
          <h2 className="text-sm font-black text-gray-900">新增寵物</h2>
          <p className="mt-1 text-xs text-gray-500">
            一個帳號可管理多隻寵物，切換後儀表板與打卡會對應不同檔案。
          </p>
        </div>
      )}

      <div>
        <label className="mb-1 block text-xs font-bold text-gray-500">
          寵物名字
        </label>
        <input
          type="text"
          required
          maxLength={50}
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="例如：豆豆"
          className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-orange-500"
        />
      </div>

      <div>
        <label className="mb-1 block text-xs font-bold text-gray-500">品種</label>
        <BreedCombobox
          breedId={form.breedId}
          breedLabel={form.breedLabel}
          onChange={(breedId, breedLabel) =>
            setForm({ ...form, breedId, breedLabel })
          }
        />
      </div>

      <CaregiverTitleField
        value={form.caregiverTitle}
        petName={form.name}
        onChange={(caregiverTitle) => setForm({ ...form, caregiverTitle })}
      />

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-xs font-bold text-gray-500">
            出生日期
          </label>
          <input
            type="date"
            value={form.birthDate}
            onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
            className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-gray-500">
            體重（kg）
          </label>
          <input
            type="number"
            required
            min={0.1}
            max={200}
            step={0.1}
            value={form.currentWeight}
            onChange={(e) =>
              setForm({ ...form, currentWeight: e.target.value })
            }
            className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-bold text-gray-500">性別</label>
        <div className="flex gap-2">
          {(['MALE', 'FEMALE'] as const).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setForm({ ...form, gender: g })}
              className={`flex-1 rounded-xl border-2 py-2 text-sm font-bold transition-all ${
                form.gender === g
                  ? 'border-orange-500 bg-orange-50 text-orange-700'
                  : 'border-gray-100 bg-gray-50 text-gray-600'
              }`}
            >
              {g === 'MALE' ? '男生' : '女生'}
            </button>
          ))}
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm text-gray-700">
        <input
          type="checkbox"
          checked={form.isNeutered}
          onChange={(e) =>
            setForm({ ...form, isNeutered: e.target.checked })
          }
          className="h-4 w-4 rounded border-gray-300 text-orange-500 focus:ring-orange-500"
        />
        已絕育
      </label>

      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
      {success && (
        <p role="status" className="text-xs font-medium text-green-600">
          寵物已新增，可於下方列表切換使用
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 py-3 text-sm font-bold text-white shadow-md transition-all hover:brightness-105 disabled:opacity-50"
      >
        {busy ? '建立中…' : submitLabel}
      </button>
    </form>
  );
}
