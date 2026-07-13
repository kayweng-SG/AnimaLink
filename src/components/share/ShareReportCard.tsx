import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { AnalyticsEvents } from '@/lib/analyticsEvents';
import { trackEvent } from '@/lib/analytics';
import { createShareLink } from '@/lib/share/createShareLink';
import {
  DEFAULT_SHARE_SCOPE,
  SHARE_SCOPE_TOGGLES,
  type ShareScope,
} from '@/lib/share/shareTypes';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { PetProfileRow } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

type ShareReportCardProps = {
  petId: string;
};

function formatExpiry(iso: string): string {
  return new Date(iso).toLocaleString('zh-TW', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function ShareReportCard({ petId }: ShareReportCardProps) {
  const { user, supabase } = useAuth();
  const [pet, setPet] = useState<PetProfileRow | null>(null);
  const [scope, setScope] = useState<ShareScope>(DEFAULT_SHARE_SCOPE);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    void (async () => {
      try {
        const { data, error } = await withTimeout(
          supabase.from('pet_profile').select('*').eq('id', petId).single(),
          REQUEST_TIMEOUT_MS,
          '載入寵物資料逾時',
        );
        if (error) throw error;
        setPet(data);
      } catch {
        setPet(null);
      }
    })();
  }, [supabase, petId]);

  const toggle = (key: keyof ShareScope) => {
    if (key === 'dateRangeStart' || key === 'dateRangeEnd') return;
    setScope((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleCreate = async () => {
    if (!supabase || !user || !pet) return;
    setBusy(true);
    setError(null);
    setCopied(false);

    try {
      const result = await createShareLink(supabase, {
        pet,
        userId: user.id,
        scope,
        ownerDisplayName: scope.includeOwnerInfo ? user.email?.split('@')[0] : null,
      });

      setShareUrl(result.shareUrl);
      setExpiresAt(result.expiresAt);

      trackEvent(AnalyticsEvents.SHARE_LINK_CREATED, {
        pet_id: pet.id,
        include_assessment: scope.includeAssessment,
        include_alerts: scope.includeAlerts,
      });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      trackEvent(AnalyticsEvents.SHARE_LINK_COPIED, { pet_id: petId });
    } catch {
      setError('無法複製連結，請手動選取');
    }
  };

  return (
    <section className="mt-6 rounded-2xl border border-orange-100 bg-white/90 p-4 shadow-sm">
      <p className="text-xs font-bold text-gray-500">限時分享報告</p>
        <p className="mt-1 text-[10px] text-gray-400">
        勾選分享範圍後產生連結，48 小時後自動失效。內容含測驗、行為曲線、常模對比、外部事件與預警指引。
      </p>

      <div className="mt-3 space-y-2">
        {SHARE_SCOPE_TOGGLES.map(([key, label]) => (
          <label
            key={key}
            className="flex items-center gap-2 text-xs text-gray-700"
          >
            <input
              type="checkbox"
              checked={scope[key]}
              onChange={() => toggle(key)}
              className="h-4 w-4 rounded border-gray-300 text-orange-500"
            />
            {label}
          </label>
        ))}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <div>
          <label className="mb-1 block text-[10px] font-bold text-gray-500">
            起始日期
          </label>
          <input
            type="date"
            value={scope.dateRangeStart}
            onChange={(e) =>
              setScope((prev) => ({ ...prev, dateRangeStart: e.target.value }))
            }
            className="w-full rounded-lg border border-gray-200 px-2 py-1.5 text-xs"
          />
        </div>
        <div>
          <label className="mb-1 block text-[10px] font-bold text-gray-500">
            結束日期
          </label>
          <input
            type="date"
            value={scope.dateRangeEnd}
            onChange={(e) =>
              setScope((prev) => ({ ...prev, dateRangeEnd: e.target.value }))
            }
            className="w-full rounded-lg border border-gray-200 px-2 py-1.5 text-xs"
          />
        </div>
      </div>

      <button
        type="button"
        disabled={busy}
        onClick={() => void handleCreate()}
        className="mt-4 w-full rounded-xl bg-orange-500 py-2.5 text-sm font-bold text-white hover:bg-orange-600 disabled:opacity-50"
      >
        {busy ? '產生中…' : '產生 48 小時分享連結'}
      </button>

      {shareUrl && (
        <div className="mt-3 rounded-xl border border-green-100 bg-green-50/80 p-3">
          <p className="text-[10px] font-bold text-green-800">
            連結已建立 · 至 {expiresAt ? formatExpiry(expiresAt) : '—'} 失效
          </p>
          <p className="mt-1 break-all text-[10px] text-gray-600">{shareUrl}</p>
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="mt-2 rounded-lg bg-white px-3 py-1.5 text-[10px] font-bold text-green-700 shadow-sm"
          >
            {copied ? '已複製' : '複製連結'}
          </button>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-2 text-xs text-red-600">
          {error}
        </p>
      )}
    </section>
  );
}
