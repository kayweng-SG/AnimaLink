import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import AlertShortcutCard from '@/components/dashboard/AlertShortcutCard';
import AlertMonitoringStatusCard from '@/components/dashboard/AlertMonitoringStatusCard';
import AssessmentPromptCard from '@/components/dashboard/AssessmentPromptCard';
import BenchmarkComparisonCard from '@/components/dashboard/BenchmarkComparisonCard';
import StreakBadge from '@/components/dashboard/StreakBadge';
import LastCheckInCard from '@/components/dashboard/LastCheckInCard';
import TodayTodoCard from '@/components/dashboard/TodayTodoCard';
import VitalityScoreCard from '@/components/dashboard/VitalityScoreCard';
import PersonalityRadarChart from '@/components/charts/PersonalityRadarChart';
import LoadingScreen from '@/components/ui/LoadingScreen';
import DashboardPetSwitcher from '@/components/dashboard/DashboardPetSwitcher';
import NoPetOnboarding from '@/components/pets/NoPetOnboarding';
import { useActivePet } from '@/context/ActivePetContext';
import { useAuth } from '@/hooks/useAuth';
import { acknowledgeAlert } from '@/lib/alerts/fetchOpenAlerts';
import {
  fetchBenchmarkComparison,
  type BenchmarkComparisonResult,
} from '@/lib/benchmark/fetchBenchmarkComparison';
import {
  fetchDashboardSnapshot,
  type DashboardSnapshot,
} from '@/lib/dashboard/fetchDashboardSnapshot';
import { MEGA_PET_NAME } from '@/lib/fetchMegaPet';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { verifySupabaseClient } from '@/lib/verifySupabaseClient';
import { AnalyticsEvents } from '@/lib/analyticsEvents';
import { trackEvent } from '@/lib/analytics';
import { createPetProfile } from '@/lib/pets/createPetProfile';
import { formatCaregiverTitleLabel } from '@/lib/pets/formatCaregiverTitle';
import type { PetProfileUpdateInput } from '@/lib/petProfile/petProfileService';

export default function DashboardPage() {
  const { user, supabase } = useAuth();
  const {
    activePet,
    activePets,
    closedPets,
    pets,
    setActivePetId,
    isLoading: petsLoading,
    error: petsError,
    reload: reloadPets,
  } = useActivePet();
  const location = useLocation();
  const [snapshot, setSnapshot] = useState<DashboardSnapshot | null>(null);
  const [benchmark, setBenchmark] = useState<BenchmarkComparisonResult | null>(
    null,
  );
  const [benchmarkLoading, setBenchmarkLoading] = useState(false);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [acknowledgingAlertId, setAcknowledgingAlertId] = useState<string | null>(
    null,
  );
  const [switchingPet, setSwitchingPet] = useState(false);

  const handleSelectPet = useCallback(
    (petId: string) => {
      if (petId === activePet?.id) return;
      setSwitchingPet(true);
      setActivePetId(petId);
      trackEvent(AnalyticsEvents.PET_SWITCHED, {
        pet_id: petId,
        source: 'dashboard_quick_switch',
      });
    },
    [activePet?.id, setActivePetId],
  );

  const loadSnapshot = useCallback(
    async (options?: { silent?: boolean; syncAlerts?: boolean }) => {
      if (!supabase || !user || !activePet) return;

      const silent = options?.silent === true;
      if (!silent) {
        setStatus('loading');
      }
      setErrorMessage(null);

      const clientStatus = await verifySupabaseClient(supabase);
      if (clientStatus.state === 'error') {
        setStatus('error');
        setErrorMessage(clientStatus.message);
        return;
      }

      try {
        const data = await fetchDashboardSnapshot(supabase, activePet, {
          syncAlerts: options?.syncAlerts ?? !silent,
        });
        setSnapshot(data);
        setStatus('ready');
        setSwitchingPet(false);

        if (!silent) {
          setBenchmarkLoading(true);
          try {
            const profileResult = await supabase
              .from('pet_profile')
              .select('birth_date, current_weight, breed_name_zh')
              .eq('id', activePet.id)
              .single();
            const comparison = await fetchBenchmarkComparison(
              supabase,
              activePet.id,
              profileResult.data?.birth_date,
              profileResult.data?.current_weight,
              profileResult.data?.breed_name_zh ?? activePet.breed_name_zh,
            );
            setBenchmark(comparison);
          } catch {
            setBenchmark(null);
          } finally {
            setBenchmarkLoading(false);
          }
        }
      } catch (error) {
        setStatus('error');
        setErrorMessage(getErrorMessage(error));
        setSwitchingPet(false);
      }
    },
    [supabase, user, activePet],
  );

  useEffect(() => {
    void loadSnapshot({ silent: status === 'ready' });
  }, [loadSnapshot, location.key]);

  useEffect(() => {
    if (!supabase || !activePet) return;

    const channel = supabase
      .channel(`alert_event:${activePet.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'alert_event',
          filter: `pet_id=eq.${activePet.id}`,
        },
        () => {
          void loadSnapshot();
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [supabase, activePet, loadSnapshot]);

  useEffect(() => {
    if (status === 'ready' && snapshot) {
      trackEvent(AnalyticsEvents.DASHBOARD_VIEWED, {
        pet_name: snapshot.pet.name,
        has_assessment: snapshot.hasCompletedAssessment,
        completion_rate: Math.round(snapshot.completionRate * 100),
        open_alerts: snapshot.openAlerts.length,
      });
    }
  }, [status, snapshot]);

  useEffect(() => {
    if (status === 'ready' && snapshot?.streak.isNewUnlock && activePet) {
      trackEvent(AnalyticsEvents.STREAK_MILESTONE_UNLOCKED, {
        pet_id: activePet.id,
        streak_days: snapshot.streak.streakDays,
      });
    }
  }, [status, snapshot, activePet]);

  const handleAcknowledgeAlert = async (alertId: string) => {
    if (!supabase || !snapshot) return;

    setAcknowledgingAlertId(alertId);
    const previousAlerts = snapshot.openAlerts;
    setSnapshot({
      ...snapshot,
      openAlerts: snapshot.openAlerts.filter((alert) => alert.id !== alertId),
    });

    try {
      await acknowledgeAlert(supabase, alertId);
      trackEvent(AnalyticsEvents.ALERT_ACKNOWLEDGED, {
        pet_id: activePet?.id ?? null,
        alert_id: alertId,
      });
    } catch (error) {
      setSnapshot((prev) =>
        prev ? { ...prev, openAlerts: previousAlerts } : prev,
      );
      setErrorMessage(getErrorMessage(error));
    } finally {
      setAcknowledgingAlertId(null);
    }
  };

  if (petsLoading || (status === 'loading' && !snapshot && activePets.length > 0 && !switchingPet)) {
    return <LoadingScreen />;
  }

  const handleCreatePet = async (input: PetProfileUpdateInput) => {
    if (!supabase || !user) throw new Error('請先登入');
    const created = await createPetProfile(supabase, user.id, input);
    await reloadPets();
    setActivePetId(created.id);
    trackEvent(AnalyticsEvents.PET_CREATED, {
      pet_id: created.id,
      pet_count: pets.length + 1,
      source: 'dashboard_onboarding',
    });
  };

  if (pets.length === 0) {
    return <NoPetOnboarding onCreatePet={handleCreatePet} />;
  }

  if (!petsError && activePets.length === 0 && closedPets.length > 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
        <p className="text-sm font-bold text-gray-700">所有寵物檔案已關閉</p>
        <p className="mt-2 text-xs text-gray-500">
          首頁暫無使用中寵物；您仍可在「我的寵物」查看歷史紀錄。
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

  if (petsError || !activePet) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-8">
        <p role="alert" className="text-sm text-red-600">
          {petsError ?? '無法載入寵物，請至寵物管理重試'}
        </p>
        <Link
          to="/pets"
          className="mt-4 rounded-xl border border-orange-200 bg-orange-50 px-4 py-2 text-sm font-bold text-orange-700"
        >
          前往寵物管理
        </Link>
      </div>
    );
  }

  if (status === 'error' && !snapshot) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-8">
        <div
          role="alert"
          className="w-full max-w-sm rounded-3xl border border-orange-100 bg-white p-8 text-center shadow-lg"
        >
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-2xl">
            ☁️
          </div>
          <h2 className="text-lg font-bold text-gray-900">暫時無法載入儀表板</h2>
          <p className="mt-2 text-sm leading-relaxed text-gray-500">{errorMessage}</p>
          <button
            type="button"
            onClick={() => void loadSnapshot()}
            className="mt-6 w-full rounded-xl border border-orange-200 bg-orange-50 py-3 text-sm font-bold text-orange-700 transition-all hover:bg-orange-100 active:scale-[0.98]"
          >
            重新連線
          </button>
        </div>
      </div>
    );
  }

  if (!snapshot) {
    if (status === 'loading') return <LoadingScreen />;
    return null;
  }

  const petName = snapshot.pet.name ?? MEGA_PET_NAME;
  const greetingLabel =
    formatCaregiverTitleLabel(petName, activePet.caregiverTitle) ||
    `${petName} 的飼主`;

  return (
    <div
      className={`flex flex-1 flex-col overflow-y-auto bg-gradient-to-br from-orange-50 via-amber-50/80 to-white px-6 pb-6 pt-10 transition-opacity duration-200 ${
        switchingPet ? 'opacity-70' : 'opacity-100'
      }`}
    >
      <header className="mb-6">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-orange-500">
          今日總覽
        </p>
        <h1 className="mt-1 text-2xl font-black text-gray-900">
          嗨，{greetingLabel} 👋
        </h1>
        <p className="mt-1 text-sm text-gray-500">數位孿生儀表板</p>
        <div className="mt-4">
          <DashboardPetSwitcher
            pets={activePets}
            activePet={activePet}
            onSelect={handleSelectPet}
            switching={switchingPet}
          />
        </div>
      </header>

      <AssessmentPromptCard
        petName={petName}
        visible={!snapshot.hasCompletedAssessment}
      />

      <AlertShortcutCard
        alerts={snapshot.openAlerts}
        petName={petName}
        acknowledgingAlertId={acknowledgingAlertId}
        onAcknowledge={(id) => void handleAcknowledgeAlert(id)}
      />

      {errorMessage && (
        <p role="alert" className="mb-4 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-600">
          {errorMessage}
        </p>
      )}

      <AlertMonitoringStatusCard
        openAlerts={snapshot.openAlerts}
        personalBaselines={snapshot.personalBaselines}
        todayPhysioScore={snapshot.todayPhysioScore}
        todayEmotionScore={snapshot.todayEmotionScore}
      />

      <Link
        to="/chat"
        className="mb-4 flex items-center gap-3 rounded-2xl border border-orange-200 bg-gradient-to-r from-orange-500 to-amber-400 px-4 py-3 text-white shadow-md transition-all hover:shadow-lg active:scale-[0.99]"
      >
        <span className="text-2xl" aria-hidden>
          💬
        </span>
        <div>
          <p className="text-sm font-bold">AI 行為諮詢</p>
          <p className="text-[10px] text-orange-50">
            結合歷史紀錄與專業語料的雙軌 RAG
          </p>
        </div>
      </Link>

      <BenchmarkComparisonCard data={benchmark} loading={benchmarkLoading} />

      <Link
        to="/reports"
        className="mb-4 flex items-center gap-3 rounded-2xl border border-emerald-100 bg-white px-4 py-3 shadow-sm transition-all hover:border-emerald-200"
      >
        <span className="text-2xl" aria-hidden>
          📊
        </span>
        <div>
          <p className="text-sm font-bold text-gray-800">行為健康週報／月報</p>
          <p className="text-[10px] text-gray-500">
            聚合打卡、基準與預警 · SSE 串流敘述
          </p>
        </div>
      </Link>

      <Link
        to="/trends"
        className="mb-4 flex items-center gap-3 rounded-2xl border border-violet-100 bg-white px-4 py-3 shadow-sm transition-all hover:border-violet-200"
      >
        <span className="text-2xl" aria-hidden>
          📈
        </span>
        <div>
          <p className="text-sm font-bold text-gray-800">行為趨勢儀表板</p>
          <p className="text-[10px] text-gray-500">
            近 7／14 天活動量、情緒曲線與打卡熱力圖
          </p>
        </div>
      </Link>

      <StreakBadge streak={snapshot.streak} />

      <VitalityScoreCard
        vitalityIndex={snapshot.vitalityIndex}
        anxietyScore={snapshot.anxietyScore}
        todayPhysioScore={snapshot.todayPhysioScore}
        todayEmotionScore={snapshot.todayEmotionScore}
        hasAssessment={snapshot.hasCompletedAssessment}
        mbtiType={snapshot.petMbtiProfile?.mbti_type}
        personalBaselineActivity={snapshot.personalBaselines.activity?.baselineMean}
        personalBaselineEmotion={snapshot.personalBaselines.emotion?.baselineMean}
      />

      {snapshot.hasCompletedAssessment && (
        <Link
          to="/assessments"
          className="mb-4 flex items-center justify-between rounded-2xl border border-gray-100 bg-white px-4 py-3 shadow-sm"
        >
          <div>
            <p className="text-sm font-bold text-gray-800">測驗紀錄</p>
            <p className="text-[10px] text-gray-500">
              查看歷次作答、結果與多筆對比
            </p>
          </div>
          <span className="text-orange-600">→</span>
        </Link>
      )}

      {snapshot.radarDimensions && (
        <section className="mb-4 rounded-2xl border border-orange-100 bg-white/90 p-4 shadow-sm">
          <p className="mb-1 text-xs font-bold text-orange-700">性格雷達預覽</p>
          <PersonalityRadarChart
            dimensions={snapshot.radarDimensions}
            petName={petName}
            height={200}
          />
        <Link
          to="/assessment"
          className="mt-2 block text-center text-[11px] font-bold text-orange-600 hover:underline"
        >
          查看完整測驗報告 →
        </Link>
        </section>
      )}

      <TodayTodoCard
        todos={snapshot.todos}
        completionRate={snapshot.completionRate}
      />

      <LastCheckInCard lastCheckIn={snapshot.lastCheckIn} />

      {snapshot.hasCompletedAssessment && (
        <Link
          to="/track"
          className="mt-2 block w-full rounded-2xl border border-orange-200 bg-white py-3 text-center text-sm font-bold text-orange-700 shadow-sm transition-all hover:bg-orange-50 active:scale-[0.98]"
        >
          開始今日打卡 →
        </Link>
      )}
    </div>
  );
}
