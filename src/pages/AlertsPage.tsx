import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AlertEventCard from '@/components/alerts/AlertEventCard';
import LoadingScreen from '@/components/ui/LoadingScreen';
import PetSelectorCard from '@/components/pets/PetSelectorCarouselCard';
import { useActivePet } from '@/context/ActivePetContext';
import { useAuth } from '@/hooks/useAuth';
import { AnalyticsEvents } from '@/lib/analyticsEvents';
import { trackEvent } from '@/lib/analytics';
import {
  acknowledgeAlert,
  acknowledgeAllOpenAlerts,
  fetchOpenAlerts,
} from '@/lib/alerts/fetchOpenAlerts';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import type { AlertEventRow } from '@/types/database';

export default function AlertsPage() {
  const { supabase } = useAuth();
  const { activePet, pets, setActivePetId, isLoading: petsLoading } = useActivePet();
  const [alerts, setAlerts] = useState<AlertEventRow[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [ackAllBusy, setAckAllBusy] = useState(false);

  const loadAlerts = useCallback(async (silent = false) => {
    if (!supabase || !activePet) return;
    if (!silent) {
      setStatus('loading');
    }
    setErrorMessage(null);

    try {
      const rows = await fetchOpenAlerts(supabase, activePet.id);
      setAlerts(rows);
      setStatus('ready');
      if (!silent) {
        trackEvent(AnalyticsEvents.ALERTS_PAGE_VIEWED, {
          pet_id: activePet.id,
          open_count: rows.length,
        });
      }
    } catch (error) {
      setStatus('error');
      setErrorMessage(getErrorMessage(error));
    }
  }, [supabase, activePet]);

  useEffect(() => {
    void loadAlerts();
  }, [loadAlerts]);

  const handleAcknowledge = async (alertId: string) => {
    if (!supabase) return;
    const previousAlerts = alerts;
    setAlerts((prev) => prev.filter((alert) => alert.id !== alertId));
    setBusyId(alertId);
    setErrorMessage(null);

    try {
      await acknowledgeAlert(supabase, alertId);
      trackEvent(AnalyticsEvents.ALERT_ACKNOWLEDGED, {
        pet_id: activePet?.id ?? null,
        alert_id: alertId,
      });
    } catch (error) {
      setAlerts(previousAlerts);
      setErrorMessage(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const handleAcknowledgeAll = async () => {
    if (!supabase || !activePet || alerts.length === 0) return;
    const previousAlerts = alerts;
    setAlerts([]);
    setAckAllBusy(true);
    setErrorMessage(null);

    try {
      const count = await acknowledgeAllOpenAlerts(supabase, activePet.id);
      trackEvent(AnalyticsEvents.ALERT_ACKNOWLEDGED, {
        pet_id: activePet.id,
        batch_count: count,
      });
    } catch (error) {
      setAlerts(previousAlerts);
      setErrorMessage(getErrorMessage(error));
    } finally {
      setAckAllBusy(false);
    }
  };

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
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-red-500">
          模組 0 · 異常預警
        </p>
        <h1 className="text-xl font-black text-gray-900">智能預警中心</h1>
        <p className="mt-1 text-sm text-gray-500">
          {activePet.name} 的動態基準異常提醒與就醫指引
        </p>
      </header>

      {pets.length > 1 && (
        <PetSelectorCard
          pets={pets}
          activePet={activePet}
          onSelect={setActivePetId}
        />
      )}

      {status === 'loading' && alerts.length === 0 && <LoadingScreen />}

      {status === 'error' && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-center">
          <p className="text-sm text-amber-800">{errorMessage}</p>
          <button
            type="button"
            onClick={() => void loadAlerts()}
            className="mt-3 text-xs font-bold text-orange-700"
          >
            重新載入
          </button>
        </div>
      )}

      {status === 'ready' && alerts.length === 0 && (
        <section className="rounded-2xl border border-dashed border-gray-200 bg-white p-8 text-center">
          <span className="text-4xl" aria-hidden>
            ✅
          </span>
          <p className="mt-3 text-sm font-bold text-gray-800">目前沒有未讀預警</p>
          <p className="mt-1 text-xs text-gray-500">
            系統會依個人基準與年齡動態閾值，在活動量或情緒異常時主動提醒
          </p>
          <Link
            to="/"
            className="mt-4 inline-block text-xs font-bold text-orange-600"
          >
            返回首頁
          </Link>
        </section>
      )}

      {status === 'ready' && alerts.length > 0 && (
        <>
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-red-700">
              {alerts.length} 則未讀預警
            </p>
            <button
              type="button"
              disabled={ackAllBusy}
              onClick={() => void handleAcknowledgeAll()}
              className="rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-[10px] font-bold text-red-700 disabled:opacity-50"
            >
              {ackAllBusy ? '處理中…' : '全部標為已讀'}
            </button>
          </div>

          <ul className="space-y-3">
            {alerts.map((alert) => (
              <li key={alert.id}>
                <AlertEventCard
                  alert={alert}
                  petName={activePet.name}
                  onAcknowledge={(id) => void handleAcknowledge(id)}
                  busy={busyId === alert.id}
                />
              </li>
            ))}
          </ul>
        </>
      )}

      {errorMessage && status === 'ready' && (
        <p role="alert" className="mt-3 text-xs text-red-600">
          {errorMessage}
        </p>
      )}

      <Link
        to="/chat"
        className="mt-6 block rounded-xl border border-orange-200 py-3 text-center text-sm font-bold text-orange-700"
      >
        前往 AI 行為諮詢
      </Link>
    </div>
  );
}
