import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PetMbtiTypeIllustration from '@/components/assessment/PetMbtiTypeIllustration';
import LoadingScreen from '@/components/ui/LoadingScreen';
import { useActivePet } from '@/context/ActivePetContext';
import { useAuth } from '@/hooks/useAuth';
import { fetchCurrentPetMbtiProfile } from '@/lib/assessment/fetchPetMbtiProfile';
import { getPetMbtiProfile } from '@/data/petMbtiMatrix';
import { fetchStreakMilestone } from '@/lib/gamification/ensureStreakMilestone';
import { STREAK_MILESTONE_DAYS } from '@/lib/gamification/computeStreak';
import { fetchStreakSummary } from '@/lib/gamification/fetchStreakSummary';
import { composeTrendInsights } from '@/lib/trends/composeTrendInsights';
import { fetchBehaviorTrendSeries } from '@/lib/trends/fetchBehaviorTrendSeries';
import { AnalyticsEvents } from '@/lib/analyticsEvents';
import { trackEvent } from '@/lib/analytics';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { formatAssessmentDate } from '@/lib/assessment/formatAssessmentDate';

export default function StreakGuidePage() {
  const { supabase } = useAuth();
  const { activePet, isLoading: petsLoading } = useActivePet();

  const [status, setStatus] = useState<'loading' | 'ready' | 'locked' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [mbtiType, setMbtiType] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [guideParagraphs, setGuideParagraphs] = useState<string[]>([]);

  const loadGuide = useCallback(async () => {
    if (!supabase || !activePet) return;
    setStatus('loading');
    setErrorMessage(null);

    try {
      const [milestone, streak, mbti, trends] = await Promise.all([
        fetchStreakMilestone(supabase, activePet.id),
        fetchStreakSummary(supabase, activePet.id),
        fetchCurrentPetMbtiProfile(supabase, activePet.id),
        fetchBehaviorTrendSeries(supabase, activePet.id, 7),
      ]);

      if (!milestone.unlocked || streak.streakDays < STREAK_MILESTONE_DAYS) {
        setStatus('locked');
        return;
      }

      const type = mbti?.mbti_type ?? null;
      setMbtiType(type);
      setExpiresAt(milestone.expiresAt);

      const profile = getPetMbtiProfile(type);
      const trendInsight = composeTrendInsights(activePet.name, trends);

      const paragraphs = [
        `恭喜！${activePet.name} 已連續打卡 ${streak.streakDays} 天，限時進階行為解讀指南已解鎖。`,
        profile
          ? `依 PET-MBTI ${type}「${profile.titleZh}」：${profile.deepTraitsZh}`
          : '完成基準測驗後，指南將結合性格類型提供更具體建議。',
        ...(profile?.careTipsZh ?? ['持續每日打卡以建立個人化行為基準。']),
        ...trendInsight.paragraphs.slice(0, 2),
        '此指南僅描述寵物行為，不涉及飼主評價；內容為規則引擎生成，非醫療診斷。',
      ];

      setGuideParagraphs(paragraphs);
      setStatus('ready');
      trackEvent(AnalyticsEvents.STREAK_GUIDE_VIEWED, {
        pet_id: activePet.id,
        mbti_type: type,
      });
    } catch (error) {
      setStatus('error');
      setErrorMessage(getErrorMessage(error));
    }
  }, [supabase, activePet]);

  useEffect(() => {
    void loadGuide();
  }, [loadGuide]);

  if (petsLoading) return <LoadingScreen />;

  if (!activePet) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <p className="text-sm text-gray-500">請先選擇寵物</p>
        <Link to="/profile" className="mt-4 text-sm font-bold text-orange-600">
          前往我的檔案
        </Link>
      </div>
    );
  }

  if (status === 'locked') {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <p className="text-4xl" aria-hidden>
          🔒
        </p>
        <h1 className="mt-3 text-lg font-black text-gray-900">進階指南尚未解鎖</h1>
        <p className="mt-2 text-sm text-gray-500">
          連續打卡 {STREAK_MILESTONE_DAYS} 天即可解鎖限時進階行為解讀（72 小時有效）
        </p>
        <Link
          to="/track"
          className="mt-6 rounded-xl bg-orange-600 px-6 py-3 text-sm font-bold text-white"
        >
          前往打卡
        </Link>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <p className="text-sm text-amber-800">{errorMessage}</p>
        <button
          type="button"
          onClick={() => void loadGuide()}
          className="mt-4 text-sm font-bold text-orange-600"
        >
          重新載入
        </button>
      </div>
    );
  }

  if (status === 'loading') return <LoadingScreen />;

  const profile = getPetMbtiProfile(mbtiType);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-8 pt-4">
      <header className="mb-4 text-center">
        <p className="text-[11px] font-bold uppercase tracking-wider text-orange-500">
          連續 {STREAK_MILESTONE_DAYS} 天解鎖
        </p>
        <h1 className="mt-1 text-xl font-black text-gray-900">進階行為解讀指南</h1>
        {expiresAt && (
          <p className="mt-1 text-[10px] text-gray-400">
            限時有效至 {formatAssessmentDate(expiresAt)}
          </p>
        )}
      </header>

      {mbtiType && (
        <div className="mb-4 flex flex-col items-center">
          <PetMbtiTypeIllustration typeCode={mbtiType} size="md" />
          <p className="mt-2 text-sm font-bold text-orange-800">
            {mbtiType}
            {profile ? ` · ${profile.titleZh}` : ''}
          </p>
        </div>
      )}

      <section className="space-y-4 rounded-2xl border border-orange-100 bg-gradient-to-br from-orange-50 to-white p-4 shadow-sm">
        {guideParagraphs.map((paragraph, index) => (
          <p key={index} className="text-sm leading-relaxed text-gray-700">
            {paragraph}
          </p>
        ))}
      </section>

      <Link
        to="/trends"
        className="mt-6 block rounded-xl border border-violet-200 bg-violet-50 py-3 text-center text-sm font-bold text-violet-800"
      >
        查看行為趨勢儀表板
      </Link>
    </div>
  );
}
