import { Link } from 'react-router-dom';
import type { StreakSummary } from '@/lib/gamification/fetchStreakSummary';
import {
  formatStreakGuideExpiry,
  isStreakGuideActive,
} from '@/lib/gamification/formatStreakGuideExpiry';
import { STREAK_MILESTONE_DAYS } from '@/lib/gamification/computeStreak';

type StreakBadgeProps = {
  streak: StreakSummary;
};

export default function StreakBadge({ streak }: StreakBadgeProps) {
  const { streakDays, rewardMessage, advancedGuideExpiresAt } = streak;
  const guideActive = isStreakGuideActive(
    streak.advancedGuideUnlocked,
    advancedGuideExpiresAt,
  );
  const expiryLabel = formatStreakGuideExpiry(advancedGuideExpiresAt);

  if (streakDays <= 0) {
    return (
      <section className="mb-4 rounded-2xl border border-dashed border-gray-200 bg-white/60 p-4">
        <p className="text-xs font-bold text-gray-500">連續紀錄養成</p>
        <p className="mt-1 text-sm text-gray-400">
          每天至少打卡一次，連續 {STREAK_MILESTONE_DAYS} 天解鎖進階行為解讀指南
        </p>
      </section>
    );
  }

  return (
    <section className="mb-4 animate-fade-in rounded-2xl border border-orange-200 bg-gradient-to-r from-orange-50 to-amber-50 p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <span className="text-3xl" aria-hidden>
          🔥
        </span>
        <div>
          <p className="text-xs font-bold text-orange-600">連續紀錄</p>
          <p className="text-2xl font-black text-gray-900">
            {streakDays}
            <span className="ml-1 text-sm font-bold text-orange-600">天</span>
          </p>
        </div>
        {streakDays >= 3 && (
          <span className="ml-auto rounded-full bg-orange-500 px-2.5 py-1 text-[10px] font-bold text-white">
            ×{streakDays}
          </span>
        )}
      </div>

      {streak.daysUntilMilestone > 0 && (
        <p className="mt-3 rounded-xl bg-white/70 px-3 py-2 text-[11px] text-gray-600">
          再堅持 <span className="font-bold text-orange-700">{streak.daysUntilMilestone}</span>{' '}
          天，解鎖限時進階行為解讀指南
        </p>
      )}

      {rewardMessage && (
        <p className="mt-3 rounded-xl bg-white/80 px-3 py-2 text-[11px] leading-relaxed text-orange-800">
          {guideActive ? '🎁 ' : '✨ '}
          {rewardMessage}
        </p>
      )}

      {guideActive && (
        <Link
          to="/guide"
          className="mt-3 block rounded-xl bg-orange-600 py-2.5 text-center text-[11px] font-bold text-white shadow-sm"
        >
          開啟限時進階行為解讀指南 →
        </Link>
      )}

      {!guideActive && streakDays >= STREAK_MILESTONE_DAYS && expiryLabel && (
        <p className="mt-2 text-center text-[10px] text-gray-500">
          指南已於 {expiryLabel} 到期；維持連續打卡可再次刷新
        </p>
      )}
    </section>
  );
}
