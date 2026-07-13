import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import BehaviorTrendChart from '@/components/trends/BehaviorTrendChart';
import CategoryHeatmap from '@/components/trends/CategoryHeatmap';
import ExternalEventsPanel from '@/components/trends/ExternalEventsPanel';
import LoadingScreen from '@/components/ui/LoadingScreen';
import PetSelectorCard from '@/components/pets/PetSelectorCarouselCard';
import { useActivePet } from '@/context/ActivePetContext';
import { useAuth } from '@/hooks/useAuth';
import { AnalyticsEvents } from '@/lib/analyticsEvents';
import { trackEvent } from '@/lib/analytics';
import { composeTrendInsights } from '@/lib/trends/composeTrendInsights';
import { fetchExternalEvents } from '@/lib/trends/fetchExternalEvents';
import {
  fetchBehaviorTrendSeries,
  type BehaviorTrendSnapshot,
} from '@/lib/trends/fetchBehaviorTrendSeries';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import type { PetExternalEventRow } from '@/types/database';

const RANGE_OPTIONS = [7, 14] as const;

export default function TrendsPage() {
  const { supabase, user } = useAuth();
  const { activePet, pets, setActivePetId, isLoading: petsLoading } = useActivePet();

  const [days, setDays] = useState<(typeof RANGE_OPTIONS)[number]>(7);
  const [snapshot, setSnapshot] = useState<BehaviorTrendSnapshot | null>(null);
  const [externalEvents, setExternalEvents] = useState<PetExternalEventRow[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadTrends = useCallback(async () => {
    if (!supabase || !activePet) return;
    setStatus('loading');
    setErrorMessage(null);

    try {
      const data = await fetchBehaviorTrendSeries(supabase, activePet.id, days);
      setSnapshot(data);

      const sinceDate = data.series[0]?.date ?? new Date().toISOString().slice(0, 10);
      const untilDate =
        data.series[data.series.length - 1]?.date ??
        new Date().toISOString().slice(0, 10);

      try {
        const events = await fetchExternalEvents(
          supabase,
          activePet.id,
          sinceDate,
          untilDate,
        );
        setExternalEvents(events);
      } catch {
        setExternalEvents([]);
      }

      setStatus('ready');
      trackEvent(AnalyticsEvents.TRENDS_VIEWED, {
        pet_id: activePet.id,
        days,
        check_ins: data.totalCheckIns,
      });
    } catch (error) {
      setStatus('error');
      setErrorMessage(getErrorMessage(error));
    }
  }, [supabase, activePet, days]);

  useEffect(() => {
    void loadTrends();
  }, [loadTrends]);

  if (petsLoading) return <LoadingScreen />;

  if (!activePet) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <p className="text-sm text-gray-500">請先選擇或建立寵物檔案</p>
        <Link to="/profile" className="mt-4 text-sm font-bold text-orange-600">
          前往我的檔案
        </Link>
      </div>
    );
  }

  const insights =
    snapshot && activePet
      ? composeTrendInsights(activePet.name, snapshot, externalEvents)
      : null;

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-8 pt-4">
      <header className="mb-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-orange-500">
          模組 3 · 行為趨勢
        </p>
        <h1 className="text-xl font-black text-gray-900">時間序列儀表板</h1>
        <p className="mt-1 text-sm text-gray-500">
          活動量與情緒變化 · 打卡熱力圖
        </p>
      </header>

      {pets.length > 1 && activePet && (
        <PetSelectorCard
          pets={pets}
          activePet={activePet}
          onSelect={setActivePetId}
        />
      )}

      <div className="mb-4 flex gap-2">
        {RANGE_OPTIONS.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => setDays(option)}
            className={`rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
              days === option
                ? 'bg-orange-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-orange-50'
            }`}
          >
            近 {option} 天
          </button>
        ))}
      </div>

      {status === 'loading' && <LoadingScreen />}

      {status === 'error' && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-center">
          <p className="text-sm text-amber-800">{errorMessage}</p>
          <button
            type="button"
            onClick={() => void loadTrends()}
            className="mt-3 text-xs font-bold text-orange-700"
          >
            重新載入
          </button>
        </div>
      )}

      {status === 'ready' && snapshot && insights && (
        <>
          <section className="mb-4 rounded-2xl border border-orange-100 bg-white p-4 shadow-sm">
            <p className="text-sm font-bold text-gray-900">{insights.headline}</p>
            <div className="mt-2 space-y-2">
              {insights.paragraphs.map((paragraph) => (
                <p key={paragraph} className="text-xs leading-relaxed text-gray-600">
                  {paragraph}
                </p>
              ))}
            </div>
          </section>

          <section className="mb-4 rounded-2xl border border-orange-100 bg-white p-4 shadow-sm">
            <p className="mb-2 text-xs font-bold text-orange-700">活動量 vs 情緒趨勢</p>
            <BehaviorTrendChart snapshot={snapshot} externalEvents={externalEvents} />
          </section>

          {supabase && (
            <ExternalEventsPanel
              supabase={supabase}
              petId={activePet.id}
              userId={user?.id}
              events={externalEvents}
              onSaved={() => void loadTrends()}
            />
          )}

          <section className="mb-4 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
            <p className="mb-2 text-xs font-bold text-gray-700">打卡熱力圖</p>
            <p className="mb-3 text-[10px] text-gray-400">
              顏色越深代表當日該項目評分越高；灰色為未打卡；紫色標記為外部事件
            </p>
            <CategoryHeatmap snapshot={snapshot} externalEvents={externalEvents} />
          </section>

          <Link
            to="/track"
            className="block rounded-xl border border-orange-200 py-3 text-center text-sm font-bold text-orange-700"
          >
            前往今日打卡
          </Link>
        </>
      )}
    </div>
  );
}
