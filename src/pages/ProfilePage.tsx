import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import ShareReportCard from '@/components/share/ShareReportCard';
import ExportReportCard from '@/components/export/ExportReportCard';
import UserProfileCard from '@/components/profile/UserProfileCard';
import CaregiverTitleField from '@/components/pets/CaregiverTitleField';
import PetAvatarUploadField from '@/components/pets/PetAvatarUploadField';
import BreedCombobox from '@/components/pets/BreedCombobox';
import NoPetOnboarding from '@/components/pets/NoPetOnboarding';
import LoadingScreen from '@/components/ui/LoadingScreen';
import CoParentingCard from '@/components/pets/CoParentingCard';
import ClosePetModal from '@/components/pets/ClosePetModal';
import PetCloseManagementSection from '@/components/pets/PetCloseManagementSection';
import PetSelectorCarouselCard from '@/components/pets/PetSelectorCarouselCard';
import { useActivePet } from '@/context/ActivePetContext';
import { useAuth } from '@/hooks/useAuth';
import { AnalyticsEvents } from '@/lib/analyticsEvents';
import { trackEvent } from '@/lib/analytics';
import { createPetProfile } from '@/lib/pets/createPetProfile';
import { closePetProfile } from '@/lib/pets/closePetProfile';
import type { PetCloseReason } from '@/lib/pets/petLifecycleTypes';
import {
  fetchPetProfileForm,
  updatePetProfile,
  validatePetProfileInput,
  type PetProfileForm,
  type PetProfileUpdateInput,
} from '@/lib/petProfile/petProfileService';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';

export default function ProfilePage() {
  const { user, supabase, signOut } = useAuth();
  const { activePet, pets, activePets, closedPets, setActivePetId, isLoading: petsLoading, reload } =
    useActivePet();
  const navigate = useNavigate();
  const location = useLocation();
  const openEditFromNav =
    (location.state as { openProfileEdit?: boolean } | null)?.openProfileEdit ===
    true;

  const [form, setForm] = useState<PetProfileForm | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [showMoreFields, setShowMoreFields] = useState(false);
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [isClosingPet, setIsClosingPet] = useState(false);
  const [closeSuccess, setCloseSuccess] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    if (!supabase || !user || !activePet) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setLoadError(null);
    setSaveSuccess(false);
    try {
      const data = await fetchPetProfileForm(supabase, activePet.id, user.id);
      setForm(data);
    } catch (error) {
      setForm(null);
      setLoadError(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, [supabase, user, activePet]);

  useEffect(() => {
    void loadProfile();
    setShowMoreFields(openEditFromNav);
  }, [loadProfile, openEditFromNav]);

  const cancelEditForm = () => {
    setShowMoreFields(false);
    setSaveError(null);
    void loadProfile();
    navigate('/profile', { replace: true, state: null });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form || !supabase || !user) return;
    setIsSaving(true);
    setSaveError(null);
    setSaveSuccess(false);

    const weight = parseFloat(form.currentWeight);
    const payload = {
      name: form.name,
      breedId: form.breedId,
      breedLabel: form.breedLabel,
      birthDate: form.birthDate,
      currentWeight: weight,
      gender: form.gender as 'MALE' | 'FEMALE',
      isNeutered: form.isNeutered,
      caregiverTitle: form.caregiverTitle,
    };

    const validationError = validatePetProfileInput(payload);
    if (validationError) {
      setShowMoreFields(true);
      setSaveError(validationError);
      setIsSaving(false);
      return;
    }

    try {
      const updated = await updatePetProfile(supabase, form.id, user.id, payload);
      setForm(updated);
      setSaveSuccess(true);
      await reload();
      setShowMoreFields(false);
      navigate('/profile', { replace: true, state: null });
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

  const handleCreatePet = async (input: PetProfileUpdateInput) => {
    if (!supabase || !user) throw new Error('請先登入');
    const created = await createPetProfile(supabase, user.id, input);
    await reload();
    setActivePetId(created.id);
    trackEvent(AnalyticsEvents.PET_CREATED, {
      pet_id: created.id,
      pet_count: pets.length + 1,
      source: 'profile_onboarding',
    });
  };

  const handleConfirmClosePet = async (reason: PetCloseReason, note: string) => {
    if (!supabase || !activePet) return;

    setIsClosingPet(true);
    setSaveError(null);

    try {
      const result = await closePetProfile(supabase, activePet.id, reason, note);
      setShowCloseModal(false);
      setShowMoreFields(false);
      setCloseSuccess(result.message);
      await reload();
      trackEvent(AnalyticsEvents.PET_CLOSED, {
        pet_id: activePet.id,
        reason,
        source: 'profile_edit',
      });
      navigate('/profile', { replace: true, state: null });
    } catch (error) {
      setSaveError(getErrorMessage(error));
    } finally {
      setIsClosingPet(false);
    }
  };

  if (petsLoading) return <LoadingScreen />;
  if (pets.length === 0) return <NoPetOnboarding onCreatePet={handleCreatePet} />;
  if (activePets.length === 0 && closedPets.length > 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
        <p className="text-sm font-bold text-gray-700">使用中寵物檔案已全數關閉</p>
        <p className="mt-2 text-xs text-gray-500">
          請至「我的寵物」查看已關閉檔案的歷史紀錄。
        </p>
        <Link
          to="/pets"
          className="mt-4 rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-bold text-white"
        >
          前往我的寵物
        </Link>
      </div>
    );
  }
  if (isLoading && !form) return <LoadingScreen />;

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
    <div className="flex flex-1 flex-col overflow-y-auto bg-gradient-to-br from-orange-50 via-amber-50/80 to-white px-6 pb-8 pt-6">
      {user && (
        <div className="mb-6">
          <UserProfileCard user={user} />
        </div>
      )}

      <header className="mb-4 text-center">
        <h1 className="text-xl font-black text-gray-900">寵物檔案</h1>
        {activePet && (
          <div className="mt-4 text-left">
            <PetSelectorCarouselCard
              variant="profile"
              pets={activePets}
              activePet={activePet}
              onSelect={setActivePetId}
              onEditProfile={() => setShowMoreFields(true)}
              isEditingProfile={showMoreFields}
              onCancelEditProfile={cancelEditForm}
            />
          </div>
        )}
      </header>

      {closeSuccess && (
        <p role="status" className="mb-4 rounded-xl bg-green-50 px-4 py-3 text-xs text-green-700">
          {closeSuccess}
        </p>
      )}

      {showMoreFields && (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="mb-4 space-y-4 rounded-2xl border border-orange-100 bg-white/90 p-4 shadow-sm"
        >
          <p className="text-xs font-bold text-gray-600">編輯檔案</p>

          <PetAvatarUploadField
            petId={form.id}
            petName={form.name}
            avatarUrl={form.avatarUrl || null}
            onAvatarChange={(avatarUrl) =>
              setForm({ ...form, avatarUrl: avatarUrl ?? '' })
            }
            onUploaded={() => void reload()}
          />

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
            <label className="mb-1 block text-xs font-bold text-gray-500">品種</label>
            <BreedCombobox
              breedId={form.breedId}
              breedLabel={form.breedLabel === '未設定' ? '' : form.breedLabel}
              onChange={(breedId, breedLabel) =>
                setForm({ ...form, breedId, breedLabel })
              }
            />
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

          <CaregiverTitleField
            value={form.caregiverTitle}
            petName={form.name}
            onChange={(caregiverTitle) => setForm({ ...form, caregiverTitle })}
          />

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
              onChange={(e) => setForm({ ...form, currentWeight: e.target.value })}
              className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-gray-500">性別</label>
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
              onChange={(e) => setForm({ ...form, isNeutered: e.target.checked })}
              className="h-4 w-4 rounded border-gray-300 text-orange-500 focus:ring-orange-500"
            />
            已絕育
          </label>

          {activePet && (
            <PetCloseManagementSection
              pet={activePet}
              busy={isClosingPet}
              onOpenClose={() => setShowCloseModal(true)}
            />
          )}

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

          <div className="flex gap-2">
            <button
              type="button"
              onClick={cancelEditForm}
              className="flex-1 rounded-xl border border-gray-200 py-2.5 text-sm font-bold text-gray-600"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex-1 rounded-xl bg-gray-900 py-2.5 text-sm font-bold text-white shadow-md transition-all hover:bg-gray-800 disabled:opacity-50"
            >
              {isSaving ? '儲存中…' : '儲存'}
            </button>
          </div>
        </form>
      )}

      {activePet && (
        <ClosePetModal
          pet={activePet}
          open={showCloseModal}
          busy={isClosingPet}
          onClose={() => setShowCloseModal(false)}
          onConfirm={(reason, note) => void handleConfirmClosePet(reason, note)}
        />
      )}

      <Link
        to="/assessments"
        className="mt-4 flex items-center justify-between rounded-2xl border border-orange-100 bg-white px-4 py-3 shadow-sm"
      >
        <div>
          <p className="text-sm font-bold text-gray-800">測驗紀錄</p>
          <p className="text-[10px] text-gray-500">歷次 PET-MBTI 結果與對比</p>
        </div>
        <span className="text-orange-600">→</span>
      </Link>

      <CoParentingCard petId={form.id} petName={form.name} />
      <ShareReportCard petId={form.id} />
      <ExportReportCard petId={form.id} />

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
