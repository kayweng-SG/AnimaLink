import { Link } from 'react-router-dom';
import { AnalyticsEvents } from '@/lib/analyticsEvents';
import { trackEvent } from '@/lib/analytics';
import type { DailyPlayRecommendation } from '@/lib/gamification/recommendDailyPlayGame';

type DailyPlayRecommendationCardProps = {
  recommendation: DailyPlayRecommendation;
  petId?: string;
};

export default function DailyPlayRecommendationCard({
  recommendation,
  petId,
}: DailyPlayRecommendationCardProps) {
  return (
    <section className="mb-5 rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50/90 to-white p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <span className="text-3xl" aria-hidden>
          {recommendation.emoji}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">
            今日正向遊戲推薦
          </p>
          <h2 className="mt-0.5 text-sm font-black text-gray-900">
            {recommendation.title}
          </h2>
          <p className="mt-1 text-[10px] text-gray-500">
            建議 {recommendation.durationMin} 分鐘 · 規則引擎推薦
          </p>
        </div>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-gray-700">
        {recommendation.description}
      </p>
      <p className="mt-2 rounded-lg bg-emerald-50/80 px-2.5 py-2 text-[10px] leading-relaxed text-emerald-800">
        {recommendation.whyToday}
      </p>
      <Link
        to="/track/play"
        onClick={() => {
          trackEvent(AnalyticsEvents.DAILY_PLAY_RECOMMENDATION_CLICKED, {
            pet_id: petId ?? null,
            game_title: recommendation.title,
          });
        }}
        className="mt-3 block rounded-xl bg-emerald-600 py-2.5 text-center text-xs font-bold text-white shadow-sm transition active:scale-[0.99]"
      >
        前往遊戲打卡紀錄 →
      </Link>
    </section>
  );
}
