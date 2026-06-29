import type { LastCheckInSummary } from '@/lib/dashboard/fetchDashboardSnapshot';

type LastCheckInCardProps = {
  lastCheckIn: LastCheckInSummary;
};

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('zh-TW', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export default function LastCheckInCard({ lastCheckIn }: LastCheckInCardProps) {
  return (
    <section className="mb-4 rounded-2xl border border-gray-100 bg-white/80 p-4 shadow-sm">
      <p className="text-xs font-bold text-gray-700">上次打卡回顧</p>
      {lastCheckIn ? (
        <div className="mt-2 flex items-center gap-3">
          <span className="text-2xl" aria-hidden>
            {lastCheckIn.icon}
          </span>
          <div>
            <p className="text-sm font-medium text-gray-800">{lastCheckIn.label}</p>
            <p className="text-[11px] text-gray-400">
              今日 {formatTime(lastCheckIn.recordTime)}
            </p>
          </div>
        </div>
      ) : (
        <p className="mt-2 text-sm text-gray-400">今日尚無打卡紀錄</p>
      )}
    </section>
  );
}
