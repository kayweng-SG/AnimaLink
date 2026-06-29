import { FormEvent, useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import LoadingScreen from '@/components/ui/LoadingScreen';
import { useAuth } from '@/hooks/useAuth';
import {
  BREED_OPTIONS,
  fetchPetProfileForm,
  updatePetProfile,
  type PetProfileForm,
} from '@/lib/petProfile/petProfileService';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import type { BreedOptionId } from '@/data/breedOptions';

export default function ProfilePage() {
  const { user, supabase, signOut } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState<PetProfileForm | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const loadProfile = useCallback(async () => {
    if (!supabase || !user) return;
    setIsLoading(true);
    setLoadError(null);
    setSaveSuccess(false);
    try {
      const data = await fetchPetProfileForm(supabase, user.id);
      setForm(data);
    } catch (error) {
      setForm(null);
      setLoadError(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, [supabase, user]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form || !supabase || !user) return;

    setIsSaving(true);
    setSaveError(null);
    setSaveSuccess(false);

    const weight = parseFloat(form.currentWeight);

    try {
      const updated = await updatePetProfile(supabase, form.id, user.id, {
        name: form.name,
        breedId: form.breedId,
        birthDate: form.birthDate,
        currentWeight: weight,
        gender: form.gender as 'MALE' | 'FEMALE',
        isNeutered: form.isNeutered,
      });
      setForm(updated);
      setSaveSuccess(true);
    } catch (error) {
      setSaveError(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  if (isLoading) return <LoadingScreen />;

  if (loadError || !form) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-8">
        <p role="alert" className="text-sm text-red-600">
          {loadError ?? '無法載入檔案'}
        </p>
        <button
          type="button"
          onClick={() => void loadProfile()}
          className="mt-4 rounded-xl border border-orange-200 bg-orange-50 px-4 py-2 text-sm font-bold text-orange-700"
        >
          重新載入
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col overflow-y-auto bg-gradient-to-br from-orange-50 via-amber-50/80 to-white px-6 pb-8 pt-10">
      <header className="mb-6 text-center">
        <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-[1.5rem] bg-gradient-to-tr from-orange-500 to-amber-400 text-4xl shadow-lg">
          🐕
        </div>
        <h1 className="text-xl font-black text-gray-900">寵物檔案</h1>
        <p className="mt-1 text-sm text-gray-500">{user?.email}</p>
      </header>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="space-y-4 rounded-2xl border border-orange-100 bg-white/90 p-4 shadow-sm"
      >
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
            className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-gray-500">
            品種
          </label>
          <select
            required
            value={form.breedId}
            onChange={(e) =>
              setForm({
                ...form,
                breedId: e.target.value as BreedOptionId | '',
              })
            }
            className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-orange-500"
          >
            <option value="">請選擇品種</option>
            {BREED_OPTIONS.map((b) => (
              <option key={b.id} value={b.id}>
                {b.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-gray-500">
            出生日期
          </label>
          <input
            type="date"
            value={form.birthDate}
            onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
            className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-gray-500">
            目前體重（kg）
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
            className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-gray-500">
            性別
          </label>
          <div className="flex gap-2">
            {(['MALE', 'FEMALE'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setForm({ ...form, gender: g })}
                className={`flex-1 rounded-xl border-2 py-2.5 text-sm font-bold transition-all ${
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

        {saveError && (
          <p role="alert" className="text-xs text-red-600">
            {saveError}
          </p>
        )}
        {saveSuccess && (
          <p role="status" className="text-xs font-medium text-green-600">
            檔案已儲存，儀表板將顯示更新後的資訊
          </p>
        )}

        <button
          type="submit"
          disabled={isSaving}
          className="w-full rounded-xl bg-gray-900 py-3 text-sm font-bold text-white shadow-md transition-all hover:bg-gray-800 disabled:opacity-50"
        >
          {isSaving ? '儲存中…' : '儲存檔案'}
        </button>
      </form>

      <button
        type="button"
        onClick={() => void handleSignOut()}
        className="mt-6 w-full rounded-2xl border border-gray-200 bg-white py-3 text-sm font-bold text-gray-600 hover:bg-gray-50"
      >
        登出
      </button>
    </div>
  );
}
