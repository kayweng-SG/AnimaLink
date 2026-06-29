import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import LoadingScreen from '@/components/ui/LoadingScreen';
import { DAILY_TRACKING_ITEMS } from '@/data/trackingCategories';
import { useTrackingPet } from '@/hooks/useTrackingPet';
import { fetchTodayRecords, hasSubCategoryToday } from '@/lib/tracking/fetchTodayRecords';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';

export default function TrackHubPage() {
  const { pet, isLoading, error, supabase } = useTrackingPet();
  const [completedSet, setCompletedSet] = useState<Set<string>>(new Set());
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadToday = useCallback(async () => {
    if (!supabase || !pet) return;
    setLoadError(null);
    try {
      const records = await fetchTodayRecords(supabase, pet.id);
      const done = new Set<string>();
      for (const item of DAILY_TRACKING_ITEMS) {
        if (hasSubCategoryToday(records, item.subCategory)) {
          done.add(item.subCategory);
        }
      }
      setCompletedSet(done);
    } catch (err) {
      setLoadError(getErrorMessage(err));
    }
  }, [supabase, pet]);

  useEffect(() => {
    void loadToday();
  }, [loadToday]);

  if (isLoading) return <LoadingScreen />;

  if (error || !pet) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-8">
        <p role="alert" className="text-sm text-red-600">
          {error ?? '無法載入寵物資料'}
        </p>
      </div>
    );
  }

  const doneCount = completedSet.size;
  const total = DAILY_TRACKING_ITEMS.length;

  return (
    <div className="flex flex-1 flex-col overflow-y-auto bg-[#FAFAFA] px-5 pb-6 pt-8">
      <header className="mb-6">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-orange-500">
          日常紀錄
        </p>
        <h1 className="mt-1 text-xl font-black text-gray-900">快速打卡</h1>
        <p className="mt-1 text-sm text-gray-500">
          今日完成 {doneCount} / {total} · 約 30 秒／項
        </p>
        {loadError && (
          <p className="mt-2 text-xs text-amber-700">{loadError}</p>
        )}
      </header>

      <div className="grid grid-cols-2 gap-3">
        {DAILY_TRACKING_ITEMS.map((item) => {
          const done = completedSet.has(item.subCategory);
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`relative flex flex-col rounded-2xl border p-4 shadow-sm transition-all active:scale-[0.98] ${
                done
                  ? 'border-green-200 bg-green-50/50 hover:border-green-300'
                  : 'border-gray-100 bg-white hover:border-orange-200 hover:shadow-md'
              }`}
            >
              {done && (
                <span className="absolute right-2 top-2 rounded-full bg-green-100 px-2 py-0.5 text-[9px] font-bold text-green-700">
                  ✓ 已打卡
                </span>
              )}
              <span className="text-2xl" aria-hidden>
                {item.icon}
              </span>
              <p className="mt-2 text-sm font-bold text-gray-900">{item.label}</p>
              <p className="mt-0.5 text-[10px] text-gray-400">
                {done ? '可再記一筆' : '點擊開始'}
              </p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
