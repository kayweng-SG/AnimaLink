import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import TodayCheckInTimeline from '@/components/tracking/TodayCheckInTimeline';
import PetAvatar from '@/components/pets/PetAvatar';
import LoadingScreen from '@/components/ui/LoadingScreen';
import PageBackButton from '@/components/nav/PageBackButton';
import { getPetCloseReasonLabel } from '@/data/petCloseReasons';
import { useActivePet } from '@/context/ActivePetContext';
import { useAuth } from '@/hooks/useAuth';
import { fetchAssessmentHistory } from '@/lib/assessment/fetchAssessmentHistory';
import { formatAssessmentDate } from '@/lib/assessment/formatAssessmentDate';
import { fetchBehaviorObservationsForPet } from '@/lib/behavior/saveBehaviorObservation';
import { AnalyticsEvents } from '@/lib/analyticsEvents';
import { trackEvent } from '@/lib/analytics';
import { setStoredActivePetId } from '@/lib/pets/activePetStorage';
import { reopenPetProfile } from '@/lib/pets/reopenPetProfile';
import { describePetClosure, formatPetClosedAt } from '@/lib/pets/describePetClosure';
import { findPetById } from '@/lib/pets/fetchUserPets';
import { isPetClosed } from '@/lib/pets/petLifecycleTypes';
import { mapObservationToDailyRow } from '@/lib/tracking/saveDailyRecord';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import type { AssessmentHistoryItem } from '@/lib/assessment/assessmentHistoryTypes';
import type { DailyBehaviorRecordRow } from '@/types/database';

export default function ClosedPetRecordsPage() {
  const { petId } = useParams<{ petId: string }>();
  const navigate = useNavigate();
  const { pets, isLoading: petsLoading, reload } = useActivePet();
  const { supabase } = useAuth();
  const pet = petId ? findPetById(pets, petId) : undefined;

  const [assessments, setAssessments] = useState<AssessmentHistoryItem[]>([]);
  const [records, setRecords] = useState<DailyBehaviorRecordRow[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isReopening, setIsReopening] = useState(false);
  const [reopenError, setReopenError] = useState<string | null>(null);

  const loadRecords = useCallback(async () => {
    if (!supabase || !pet || !isPetClosed(pet)) return;

    setIsLoading(true);
    setLoadError(null);

    try {
      const [history, observations] = await Promise.all([
        fetchAssessmentHistory(supabase, pet.id),
        fetchBehaviorObservationsForPet(supabase, pet.id),
      ]);

      setAssessments(history);
      setRecords(
        observations
          .slice(0, 120)
          .map(mapObservationToDailyRow),
      );
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, [supabase, pet]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const handleReopen = async () => {
    if (!supabase || !pet) return;
    const confirmed = window.confirm(
      `確定要重新開啟「${pet.name}」的檔案嗎？\n\n重新開啟後將再次出現在首頁，可繼續打卡與測驗。`,
    );
    if (!confirmed) return;

    setIsReopening(true);
    setReopenError(null);
    try {
      await reopenPetProfile(supabase, pet.id);
      setStoredActivePetId(pet.id);
      await reload();
      trackEvent(AnalyticsEvents.PET_REOPENED, { pet_id: pet.id, source: 'records_page' });
      navigate('/', { replace: true });
    } catch (error) {
      setReopenError(getErrorMessage(error));
    } finally {
      setIsReopening(false);
    }
  };

  if (petsLoading) return <LoadingScreen />;

  if (!pet || !isPetClosed(pet)) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-8">
        <p role="alert" className="text-sm text-red-600">
          找不到已關閉的寵物紀錄
        </p>
        <Link
          to="/pets"
          className="mt-4 rounded-xl bg-gray-900 px-4 py-2 text-sm font-bold text-white"
        >
          返回我的寵物
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col overflow-y-auto bg-[#FAFAFA]">
      <div className="flex items-center gap-2 border-b border-gray-100 bg-white px-3 py-2">
        <PageBackButton fallbackTo="/pets" />
        <h1 className="text-sm font-bold text-gray-800">{pet.name} · 歷史紀錄</h1>
      </div>

      <div className="space-y-4 p-4">
        <section className="rounded-2xl border border-gray-200 bg-gray-50 p-4">
          <div className="flex items-start gap-3">
            <PetAvatar
              name={pet.name}
              avatarUrl={pet.avatarUrl}
              size="md"
              grayscale
            />
            <div>
              <p className="text-sm font-black text-gray-700">{pet.name}</p>
              <span className="mt-1 inline-block rounded-full bg-gray-200 px-2 py-0.5 text-[10px] font-bold text-gray-600">
                已關閉
              </span>
              <p className="mt-2 text-xs text-gray-600">
                {getPetCloseReasonLabel(pet.closedReason ?? '')}
                {pet.closedAt ? ` · ${formatPetClosedAt(pet.closedAt)}` : ''}
              </p>
              {pet.closedReasonNote && (
                <p className="mt-1 text-[11px] text-gray-500">{pet.closedReasonNote}</p>
              )}
              {describePetClosure(pet) && (
                <p className="mt-2 text-[10px] text-gray-400">
                  以下為關閉前累積的打卡與測驗資料（唯讀）
                </p>
              )}
              {pet.bindingRole === 'PRIMARY' && (
                <button
                  type="button"
                  onClick={() => void handleReopen()}
                  disabled={isReopening}
                  className="mt-3 rounded-xl border border-orange-200 bg-orange-50 px-3 py-2 text-xs font-bold text-orange-700 transition-all hover:border-orange-300 hover:bg-orange-100 disabled:opacity-50"
                >
                  {isReopening ? '處理中…' : '重新開啟此寵物'}
                </button>
              )}
            </div>
          </div>
        </section>

        {reopenError && (
          <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-xs text-red-600">
            {reopenError}
          </p>
        )}

        {loadError && (
          <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-xs text-red-600">
            {loadError}
          </p>
        )}

        {isLoading ? (
          <LoadingScreen />
        ) : (
          <>
            <section className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
              <h2 className="text-xs font-bold text-gray-700">行為測驗紀錄</h2>
              <p className="mt-1 text-[10px] text-gray-400">
                共 {assessments.length} 筆完成測驗
              </p>
              {assessments.length === 0 ? (
                <p className="mt-3 text-xs text-gray-500">尚無測驗紀錄</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {assessments.slice(0, 10).map((item) => (
                    <li key={item.id}>
                      <Link
                        to={`/assessments/${item.id}`}
                        className="block rounded-xl border border-gray-100 bg-gray-50/80 px-3 py-2.5 text-xs hover:border-orange-200"
                      >
                        <p className="font-bold text-gray-800">
                          {item.mbtiTitleZh ?? item.framework}
                        </p>
                        <p className="mt-0.5 text-[10px] text-gray-500">
                          {formatAssessmentDate(item.completedAt)}
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
              <h2 className="text-xs font-bold text-gray-700">打卡紀錄</h2>
              <p className="mt-1 text-[10px] text-gray-400">
                顯示最近 {records.length} 筆
              </p>
              {records.length === 0 ? (
                <p className="mt-3 text-xs text-gray-500">尚無打卡紀錄</p>
              ) : (
                <TodayCheckInTimeline records={records} />
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
