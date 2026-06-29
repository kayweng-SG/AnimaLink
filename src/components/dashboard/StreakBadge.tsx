import type { StreakSummary } from '@/lib/gamification/fetchStreakSummary';
import { STREAK_MILESTONE_DAYS } from '@/lib/gamification/computeStreak';

type StreakBadgeProps = {
  streak: StreakSummary;
};

export default function StreakBadge({ streak }: StreakBadgeProps) {
  const { streakDays, rewardMessage } = streak;

  if (streakDays <= 0) {
    return (
      <section className="mb-4 rounded-2xl border border-dashed border-gray-200 bg-white/60 p-4">
        <p className="text-xs font-bold text-gray-500">連續紀錄養成</p>
        <p className="mt-1 text-sm text-gray-400">
          每天至少打卡一次，解鎖進階行為解讀指南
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
      {rewardMessage && (
        <p className="mt-3 rounded-xl bg-white/80 px-3 py-2 text-[11px] leading-relaxed text-orange-800">
          {streakDays >= STREAK_MILESTONE_DAYS ? '🎁 ' : '✨ '}
          {rewardMessage}
        </p>
      )}
    </section>
  );
}
