import { Link } from 'react-router-dom';
import type { StreakSummary } from '@/lib/gamification/fetchStreakSummary';
import {
  formatStreakGuideExpiry,
  isStreakGuideActive,
} from '@/lib/gamification/formatStreakGuideExpiry';
import { STREAK_MILESTONE_DAYS } from '@/lib/gamification/computeStreak';

type StreakProgressCardProps = {
  streak: StreakSummary;
};

export default function StreakProgressCard({ streak }: StreakProgressCardProps) {
  const guideActive = isStreakGuideActive(
    streak.advancedGuideUnlocked,
    streak.advancedGuideExpiresAt,
  );
  const progress = Math.min(
    100,
    Math.round((streak.streakDays / STREAK_MILESTONE_DAYS) * 100),
  );

  return (
    <section className="mb-5 rounded-2xl border border-orange-100 bg-gradient-to-r from-orange-50/80 to-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-orange-600">
            連續打卡進度
          </p>
          <p className="mt-0.5 text-sm font-black text-gray-900">
            {streak.streakDays > 0 ? `已連續 ${streak.streakDays} 天` : '尚未開始連續紀錄'}
          </p>
        </div>
        <span className="text-2xl" aria-hidden>
          🔥
        </span>
      </div>

      <div className="mt-3 h-2 overflow-hidden rounded-full bg-orange-100">
        <div
          className="h-full rounded-full bg-gradient-to-r from-orange-400 to-orange-600 transition-all"
          style={{ width: `${progress}%` }}
        />
      </div>

      <p className="mt-2 text-[10px] text-gray-500">
        {guideActive ? (
          <>
            進階指南已解鎖
            {streak.advancedGuideExpiresAt && (
              <> · 有效至 {formatStreakGuideExpiry(streak.advancedGuideExpiresAt)}</>
            )}
          </>
        ) : streak.daysUntilMilestone > 0 ? (
          <>再 {streak.daysUntilMilestone} 天解鎖限時進階行為解讀指南</>
        ) : (
          <>連續 {STREAK_MILESTONE_DAYS} 天可解鎖限時進階指南</>
        )}
      </p>

      {guideActive && (
        <Link
          to="/guide"
          className="mt-3 block rounded-xl border border-orange-200 bg-white py-2 text-center text-[11px] font-bold text-orange-700"
        >
          查看進階行為解讀指南 →
        </Link>
      )}
    </section>
  );
}
