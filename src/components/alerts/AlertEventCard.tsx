import { Link } from 'react-router-dom';
import {
  getAlertHeadline,
  getAlertMetricLabel,
  isCriticalAlert,
  ALERT_SEVERITY_LABELS,
} from '@/lib/alerts/describeAlert';
import { formatRecordTimeDisplay } from '@/lib/tracking/recordDateTime';
import type { AlertEventRow } from '@/types/database';

type AlertEventCardProps = {
  alert: AlertEventRow;
  petName: string;
  onAcknowledge: (alertId: string) => void;
  busy?: boolean;
  compact?: boolean;
};

export default function AlertEventCard({
  alert,
  petName,
  onAcknowledge,
  busy = false,
  compact = false,
}: AlertEventCardProps) {
  const critical = isCriticalAlert(alert.severity);
  const severityLabel = ALERT_SEVERITY_LABELS[alert.severity] ?? alert.severity;

  return (
    <article
      className={`rounded-2xl border p-4 ${
        critical
          ? 'border-red-300 bg-gradient-to-br from-red-50 to-orange-50'
          : 'border-orange-200 bg-gradient-to-br from-orange-50/80 to-white'
      }`}
    >
      <div className="flex items-start gap-3">
        <span className="text-2xl" aria-hidden>
          {critical ? '🆘' : '🚨'}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[10px] font-bold uppercase tracking-wide text-red-600">
              {severityLabel} · {getAlertMetricLabel(alert.metric_key)}
            </p>
            {alert.triggered_at && (
              <time
                dateTime={alert.triggered_at}
                className="text-[10px] text-gray-400"
              >
                {formatRecordTimeDisplay(alert.triggered_at)}
              </time>
            )}
          </div>
          <h3 className="mt-1 text-sm font-black text-gray-900">
            {getAlertHeadline(alert)}
          </h3>
          <p className="mt-1 text-xs text-gray-600">
            基準 {alert.baseline_value} → 今日 {alert.current_value}
          </p>

          {!compact && alert.guidance_title && (
            <p className="mt-2 text-xs font-bold text-orange-800">
              🏥 {alert.guidance_title}
            </p>
          )}
          {!compact && alert.guidance_body && (
            <p className="mt-1 text-[11px] leading-relaxed text-gray-700">
              {alert.guidance_body}
            </p>
          )}

          {compact && alert.guidance_title && (
            <p className="mt-2 text-[11px] font-medium text-orange-800">
              {alert.guidance_title}
            </p>
          )}

          <p className="mt-2 text-[10px] text-gray-400">
            本提醒僅供參考，不能取代獸醫診斷。
          </p>
        </div>
      </div>

      <div className={`mt-3 flex gap-2 ${compact ? 'flex-col sm:flex-row' : ''}`}>
        <button
          type="button"
          disabled={busy}
          onClick={() => onAcknowledge(alert.id)}
          className="flex-1 rounded-xl bg-red-600 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50"
        >
          {busy ? '處理中…' : '我知道了'}
        </button>
        <Link
          to={`/chat?alertId=${alert.id}`}
          state={{ petName }}
          className="flex-1 rounded-xl border border-orange-300 bg-white py-2 text-center text-xs font-bold text-orange-700 hover:bg-orange-50"
        >
          諮詢 AI 關於此預警
        </Link>
      </div>
    </article>
  );
}
