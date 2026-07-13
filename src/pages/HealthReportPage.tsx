import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import BehaviorTrendChart from '@/components/trends/BehaviorTrendChart';
import StreamingReport from '@/components/StreamingReport';
import LoadingScreen from '@/components/ui/LoadingScreen';
import PetSelectorCard from '@/components/pets/PetSelectorCarouselCard';
import { useActivePet } from '@/context/ActivePetContext';
import { useAuth } from '@/hooks/useAuth';
import { AnalyticsEvents } from '@/lib/analyticsEvents';
import { trackEvent } from '@/lib/analytics';
import {
  aggregateHealthReport,
  type HealthReportPeriod,
  type HealthReportSnapshot,
} from '@/lib/reports/aggregateHealthReport';
import { composeHealthReportNarrative } from '@/lib/reports/composeHealthReportNarrative';
import { fetchExternalEvents } from '@/lib/trends/fetchExternalEvents';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import type { PetExternalEventRow } from '@/types/database';

const PERIOD_OPTIONS: HealthReportPeriod[] = [7, 30];

export default function HealthReportPage() {
  const { supabase } = useAuth();
  const { activePet, pets, setActivePetId, isLoading: petsLoading } = useActivePet();

  const [periodDays, setPeriodDays] = useState<HealthReportPeriod>(7);
  const [snapshot, setSnapshot] = useState<HealthReportSnapshot | null>(null);
  const [externalEvents, setExternalEvents] = useState<PetExternalEventRow[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadReport = useCallback(async () => {
    if (!supabase || !activePet) return;
    setStatus('loading');
    setErrorMessage(null);

    try {
      const data = await aggregateHealthReport(supabase, activePet, periodDays);
      setSnapshot(data);

      const sinceDate = data.trends.series[0]?.date ?? new Date().toISOString().slice(0, 10);
      const untilDate =
        data.trends.series[data.trends.series.length - 1]?.date ??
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
      trackEvent(AnalyticsEvents.HEALTH_REPORT_VIEWED, {
        pet_id: activePet.id,
        period_days: periodDays,
      });
    } catch (error) {
      setStatus('error');
      setErrorMessage(getErrorMessage(error));
    }
  }, [supabase, activePet, periodDays]);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  const narrative = useMemo(
    () => (snapshot ? composeHealthReportNarrative(snapshot) : null),
    [snapshot],
  );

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

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-8 pt-4">
      <header className="mb-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-orange-500">
          模組 5 · 行為健康報告
        </p>
        <h1 className="text-xl font-black text-gray-900">週報／月報</h1>
        <p className="mt-1 text-sm text-gray-500">
          聚合打卡、基準、預警與趨勢 · SSE 串流敘述
        </p>
      </header>

      {pets.length > 1 && (
        <PetSelectorCard
          pets={pets}
          activePet={activePet}
          onSelect={setActivePetId}
        />
      )}

      <div className="mb-4 flex gap-2">
        {PERIOD_OPTIONS.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => setPeriodDays(option)}
            className={`rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
              periodDays === option
                ? 'bg-orange-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-orange-50'
            }`}
          >
            近 {option} 天{option === 7 ? '（週報）' : '（月報）'}
          </button>
        ))}
      </div>

      {status === 'loading' && <LoadingScreen />}

      {status === 'error' && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-center">
          <p className="text-sm text-amber-800">{errorMessage}</p>
          <button
            type="button"
            onClick={() => void loadReport()}
            className="mt-3 text-xs font-bold text-orange-700"
          >
            重新載入
          </button>
        </div>
      )}

      {status === 'ready' && snapshot && narrative && (
        <>
          <section className="mb-4 rounded-2xl border border-orange-100 bg-white p-4 shadow-sm">
            <p className="text-sm font-bold text-gray-900">{narrative.headline}</p>
            <p className="mt-1 text-[10px] text-gray-500">
              打卡 {snapshot.trends.totalCheckIns} 筆 · 連續 {snapshot.streakDays} 天
              {snapshot.mbtiType ? ` · PET-MBTI ${snapshot.mbtiType}` : ''}
            </p>
          </section>

          <section className="mb-4 rounded-2xl border border-orange-100 bg-white p-4 shadow-sm">
            <p className="mb-2 text-xs font-bold text-orange-700">趨勢預覽</p>
            <BehaviorTrendChart
              snapshot={snapshot.trends}
              externalEvents={externalEvents}
              height={180}
            />
          </section>

          <div className="mb-4">
            <StreamingReport
              petName={snapshot.petName}
              isActive
              sections={narrative.streamingSections}
              reportTitle="行為健康報告"
            />
          </div>

          <Link
            to="/trends"
            className="block rounded-xl border border-orange-200 py-3 text-center text-sm font-bold text-orange-700"
          >
            查看完整趨勢儀表板
          </Link>
        </>
      )}
    </div>
  );
}
