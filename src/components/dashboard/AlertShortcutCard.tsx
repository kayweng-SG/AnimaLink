import { Link } from 'react-router-dom';
import AlertEventCard from '@/components/alerts/AlertEventCard';
import type { AlertEventRow } from '@/types/database';

type AlertShortcutCardProps = {
  alerts: AlertEventRow[];
  petName: string;
  acknowledgingAlertId?: string | null;
  onAcknowledge: (alertId: string) => void;
};

export default function AlertShortcutCard({
  alerts,
  petName,
  acknowledgingAlertId = null,
  onAcknowledge,
}: AlertShortcutCardProps) {
  if (alerts.length === 0) return null;

  const primary = alerts[0];

  return (
    <section className="mb-4 space-y-3">
      <AlertEventCard
        alert={primary}
        petName={petName}
        onAcknowledge={onAcknowledge}
        busy={acknowledgingAlertId === primary.id}
        compact
      />

      {alerts.length > 1 && (
        <Link
          to="/alerts"
          className="block rounded-xl border border-red-200 bg-red-50/50 py-2.5 text-center text-xs font-bold text-red-700 hover:bg-red-50"
        >
          查看全部 {alerts.length} 則未讀預警 →
        </Link>
      )}
    </section>
  );
}
