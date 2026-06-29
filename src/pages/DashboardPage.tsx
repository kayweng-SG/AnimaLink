import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import AssessmentPromptCard from '@/components/dashboard/AssessmentPromptCard';
import StreakBadge from '@/components/dashboard/StreakBadge';
import LastCheckInCard from '@/components/dashboard/LastCheckInCard';
import TodayTodoCard from '@/components/dashboard/TodayTodoCard';
import VitalityScoreCard from '@/components/dashboard/VitalityScoreCard';
import PersonalityRadarChart from '@/components/charts/PersonalityRadarChart';
import LoadingScreen from '@/components/ui/LoadingScreen';
import { useAuth } from '@/hooks/useAuth';
import {
  fetchDashboardSnapshot,
  type DashboardSnapshot,
} from '@/lib/dashboard/fetchDashboardSnapshot';
import { MEGA_PET_NAME } from '@/lib/fetchMegaPet';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { verifySupabaseClient } from '@/lib/verifySupabaseClient';
import { AnalyticsEvents } from '@/lib/analyticsEvents';
import { trackEvent } from '@/lib/analytics';

export default function DashboardPage() {
  const { user, supabase } = useAuth();
  const location = useLocation();
  const [snapshot, setSnapshot] = useState<DashboardSnapshot | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadSnapshot = useCallback(async () => {
    if (!supabase || !user) return;

    setStatus('loading');
    setErrorMessage(null);

    const clientStatus = await verifySupabaseClient(supabase);
    if (clientStatus.state === 'error') {
      setStatus('error');
      setErrorMessage(clientStatus.message);
      return;
    }

    try {
      const data = await fetchDashboardSnapshot(supabase, user.id);
      setSnapshot(data);
      setStatus('ready');
    } catch (error) {
      setStatus('error');
      setErrorMessage(getErrorMessage(error));
    }
  }, [supabase, user]);

  useEffect(() => {
    void loadSnapshot();
  }, [loadSnapshot, location.key]);

  useEffect(() => {
    if (status === 'ready' && snapshot) {
      trackEvent(AnalyticsEvents.DASHBOARD_VIEWED, {
        pet_name: snapshot.pet.name,
        has_assessment: snapshot.hasCompletedAssessment,
        completion_rate: Math.round(snapshot.completionRate * 100),
      });
    }
  }, [status, snapshot]);

  if (status === 'loading') {
    return <LoadingScreen />;
  }

  if (status === 'error') {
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

  if (!snapshot) return null;

  const petName = snapshot.pet.name ?? MEGA_PET_NAME;

  return (
    <div className="flex flex-1 flex-col overflow-y-auto bg-gradient-to-br from-orange-50 via-amber-50/80 to-white px-6 pb-6 pt-10">
      <header className="mb-6">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-orange-500">
          今日總覽
        </p>
        <h1 className="mt-1 text-2xl font-black text-gray-900">
          嗨，{petName} 的飼主 👋
        </h1>
        <p className="mt-1 text-sm text-gray-500">數位孿生儀表板</p>
      </header>

      <AssessmentPromptCard
        petName={petName}
        visible={!snapshot.hasCompletedAssessment}
      />

      <StreakBadge streak={snapshot.streak} />

      <VitalityScoreCard
        vitalityIndex={snapshot.vitalityIndex}
        anxietyScore={snapshot.anxietyScore}
        hasAssessment={snapshot.hasCompletedAssessment}
      />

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
