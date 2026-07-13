import { useCallback, useEffect, useMemo, useState } from 'react';
import BehaviorHotTopicsPanel from '@/components/benchmark/BehaviorHotTopicsPanel';
import BenchmarkBreedGroupPanel from '@/components/benchmark/BenchmarkBreedGroupPanel';
import BenchmarkLifeStagePanel from '@/components/benchmark/BenchmarkLifeStagePanel';
import BenchmarkNormBarChart from '@/components/benchmark/BenchmarkNormBarChart';
import HouseholdPetsBenchmarkPanel from '@/components/benchmark/HouseholdPetsBenchmarkPanel';
import PageTopBar from '@/components/nav/PageTopBar';
import LoadingScreen from '@/components/ui/LoadingScreen';
import PetSelectorCard from '@/components/pets/PetSelectorCarouselCard';
import { useActivePet } from '@/context/ActivePetContext';
import { useAuth } from '@/hooks/useAuth';
import { trackEvent } from '@/lib/analytics';
import { AnalyticsEvents } from '@/lib/analyticsEvents';
import { WEIGHT_BAND_LABEL_ZH } from '@/lib/benchmark/computeWeightBand';
import {
  fetchBenchmarkComparison,
  type BenchmarkComparisonResult,
} from '@/lib/benchmark/fetchBenchmarkComparison';
import { fetchHouseholdPetsBenchmark } from '@/lib/benchmark/fetchHouseholdPetsBenchmark';
import type { HouseholdPetBenchmark } from '@/lib/benchmark/fetchHouseholdPetsBenchmark';
import {
  fetchBreedGroupNormOverview,
  fetchLifeStageNormOverview,
  type BreedGroupNormPoint,
  type LifeStageNormPoint,
} from '@/lib/benchmark/fetchBenchmarkNormOverviews';
import { BENCHMARK_BREED_GROUP_LABEL } from '@/lib/benchmark/resolveBenchmarkBreedGroup';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';

const LIFE_STAGE_LABEL: Record<string, string> = {
  PUPPY: '幼犬',
  ADULT: '成犬',
  SENIOR: '高齡',
};

const METRIC_TABS = [
  { key: 'activity_level', label: '活動量' },
  { key: 'emotion_level', label: '情緒指標' },
] as const;

type MetricTabKey = (typeof METRIC_TABS)[number]['key'];

export default function BenchmarkPage() {
  const { supabase } = useAuth();
  const { activePet, pets, setActivePetId, isLoading: petsLoading } =
    useActivePet();

  const [comparison, setComparison] = useState<BenchmarkComparisonResult | null>(
    null,
  );
  const [lifeStageNorms, setLifeStageNorms] = useState<LifeStageNormPoint[]>(
    [],
  );
  const [breedGroupNorms, setBreedGroupNorms] = useState<BreedGroupNormPoint[]>(
    [],
  );
  const [householdRows, setHouseholdRows] = useState<HouseholdPetBenchmark[]>(
    [],
  );
  const [metricTab, setMetricTab] = useState<MetricTabKey>('activity_level');
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const activePets = useMemo(
    () => pets.filter((pet) => pet.lifecycleStatus !== 'closed'),
    [pets],
  );

  const loadBenchmark = useCallback(async () => {
    if (!supabase || !activePet) return;

    setStatus('loading');
    setErrorMessage(null);

    try {
      const profileResult = await supabase
        .from('pet_profile')
        .select('birth_date, current_weight, breed_name_zh')
        .eq('id', activePet.id)
        .single();

      const birthDate =
        profileResult.data?.birth_date ?? activePet.birth_date;
      const breedNameZh =
        profileResult.data?.breed_name_zh ?? activePet.breed_name_zh;

      const comparisonResult = await fetchBenchmarkComparison(
        supabase,
        activePet.id,
        birthDate,
        profileResult.data?.current_weight,
        breedNameZh,
      );
      setComparison(comparisonResult);

      const [lifeStageData, breedGroupData] = await Promise.all([
        fetchLifeStageNormOverview(
          supabase,
          comparisonResult.breedGroup,
          metricTab,
        ),
        fetchBreedGroupNormOverview(
          supabase,
          comparisonResult.lifeStage,
          metricTab,
        ),
      ]);
      setLifeStageNorms(lifeStageData);
      setBreedGroupNorms(breedGroupData);

      if (activePets.length > 1) {
        try {
          const household = await fetchHouseholdPetsBenchmark(
            supabase,
            activePets,
          );
          setHouseholdRows(household);
        } catch {
          setHouseholdRows([]);
        }
      } else {
        setHouseholdRows([]);
      }

      setStatus('ready');
      trackEvent(AnalyticsEvents.BENCHMARK_PAGE_VIEWED, {
        pet_id: activePet.id,
        breed_group: comparisonResult.breedGroup,
        life_stage: comparisonResult.lifeStage,
      });
    } catch (error) {
      setStatus('error');
      setErrorMessage(getErrorMessage(error));
    }
  }, [supabase, activePet, activePets, metricTab]);

  useEffect(() => {
    void loadBenchmark();
  }, [loadBenchmark]);

  if (petsLoading) return <LoadingScreen />;

  if (!activePet) {
    return (
      <div className="flex flex-1 flex-col">
        <PageTopBar />
        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <p className="text-sm text-gray-500">請先選擇或建立寵物檔案</p>
        </div>
      </div>
    );
  }

  const lifeStageLabel =
    LIFE_STAGE_LABEL[comparison?.lifeStage ?? ''] ?? comparison?.lifeStage ?? '';
  const breedGroupLabel =
    BENCHMARK_BREED_GROUP_LABEL[comparison?.breedGroup ?? 'all'];
  const weightBandLabel = comparison?.weightBand
    ? WEIGHT_BAND_LABEL_ZH[comparison.weightBand]
    : null;
  const selectedMetric = comparison?.metrics.find(
    (m) => m.metricKey === metricTab,
  );
  const selectedMetricLabel =
    METRIC_TABS.find((t) => t.key === metricTab)?.label ?? metricTab;

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <PageTopBar />

      <div className="px-4 pb-8 pt-4">
        <header className="mb-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-blue-600">
            模組 4 · Global Benchmarking
          </p>
          <h1 className="text-xl font-black text-gray-900">全局常模對比</h1>
          <p className="mt-1 text-sm text-gray-500">
            與同齡、同體型犬溫和對比 · 避免過度焦慮
          </p>
          {comparison && (
            <p className="mt-1 text-[10px] text-gray-400">
              {breedGroupLabel} · {lifeStageLabel}
              {weightBandLabel ? ` · ${weightBandLabel}` : ''}
            </p>
          )}
        </header>

        {activePets.length > 1 && (
          <PetSelectorCard
            pets={activePets}
            activePet={activePet}
            onSelect={setActivePetId}
          />
        )}

        <div className="mb-4 flex gap-2">
          {METRIC_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setMetricTab(tab.key)}
              className={`rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
                metricTab === tab.key
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-blue-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {status === 'loading' && (
          <div className="animate-pulse space-y-4">
            <div className="h-40 rounded-2xl bg-gray-100" />
            <div className="h-32 rounded-2xl bg-gray-100" />
          </div>
        )}

        {status === 'error' && (
          <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-6 text-center">
            <p className="text-sm text-red-700">{errorMessage}</p>
            <button
              type="button"
              onClick={() => void loadBenchmark()}
              className="mt-3 rounded-full bg-red-600 px-4 py-2 text-xs font-bold text-white"
            >
              重新載入
            </button>
          </div>
        )}

        {status === 'ready' && comparison && (
          <div className="space-y-4">
            {!comparison.weightBand && (
              <p className="rounded-xl bg-amber-50 px-3 py-2 text-[10px] leading-relaxed text-amber-800">
                補上寵物體重後，常模對比會更精準（依同體型帶分層）。
              </p>
            )}

            <BenchmarkNormBarChart metrics={comparison.metrics} />

            <BenchmarkLifeStagePanel
              points={lifeStageNorms}
              metricLabel={selectedMetricLabel}
              breedGroupLabel={breedGroupLabel}
              currentLifeStage={comparison.lifeStage}
              petValue={selectedMetric?.petValue ?? null}
            />

            <BenchmarkBreedGroupPanel
              points={breedGroupNorms}
              metricLabel={selectedMetricLabel}
              lifeStageLabel={lifeStageLabel}
              currentBreedGroup={comparison.breedGroup}
            />

            {householdRows.length > 1 && (
              <HouseholdPetsBenchmarkPanel
                rows={householdRows}
                pets={activePets}
              />
            )}

            <BehaviorHotTopicsPanel metrics={comparison.metrics} />
          </div>
        )}
      </div>
    </div>
  );
}
