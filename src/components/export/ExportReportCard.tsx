import { useEffect, useState } from 'react';

import { useAuth } from '@/hooks/useAuth';

import { AnalyticsEvents } from '@/lib/analyticsEvents';

import { trackEvent } from '@/lib/analytics';

import { buildClinicalTsv } from '@/lib/export/buildClinicalCsv';

import {

  downloadClinicalReportPdf,

  downloadClinicalReportPng,

} from '@/lib/export/downloadClinicalReportFile';

import { downloadTsvFile } from '@/lib/export/downloadExportFile';

import { buildShareSnapshot } from '@/lib/share/buildShareSnapshot';

import {

  DEFAULT_SHARE_SCOPE,

  SHARE_SCOPE_TOGGLES,

  type ShareScope,

} from '@/lib/share/shareTypes';

import { getErrorMessage } from '@/lib/utils/getErrorMessage';

import { withTimeout } from '@/lib/utils/withTimeout';

import type { PetProfileRow } from '@/types/database';



const REQUEST_TIMEOUT_MS = 15_000;



type ExportReportCardProps = {

  petId: string;

};



export default function ExportReportCard({ petId }: ExportReportCardProps) {

  const { user, supabase } = useAuth();

  const [pet, setPet] = useState<PetProfileRow | null>(null);

  const [scope, setScope] = useState<ShareScope>(DEFAULT_SHARE_SCOPE);

  const [busy, setBusy] = useState(false);

  const [error, setError] = useState<string | null>(null);



  useEffect(() => {

    if (!supabase) return;

    void (async () => {

      try {

        const { data, error: fetchError } = await withTimeout(

          supabase.from('pet_profile').select('*').eq('id', petId).single(),

          REQUEST_TIMEOUT_MS,

          '載入寵物資料逾時',

        );

        if (fetchError) throw fetchError;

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



  const buildPayload = async () => {

    if (!supabase || !user || !pet) {

      throw new Error('請先登入並載入寵物檔案');

    }

    return buildShareSnapshot(

      supabase,

      pet,

      scope,

      scope.includeOwnerInfo ? user.email?.split('@')[0] : null,

    );

  };



  const exportBaseName = () => {

    const safeName = pet?.name?.replace(/[^\w\u4e00-\u9fff-]/g, '') || 'pet';

    return `AnimaLink_${safeName}_${scope.dateRangeEnd}`;

  };



  const handleExportCsv = async () => {

    setBusy(true);

    setError(null);

    try {

      const payload = await buildPayload();

      const tsv = buildClinicalTsv(payload);

      downloadTsvFile(`${exportBaseName()}.tsv`, tsv);

      trackEvent(AnalyticsEvents.CLINICAL_EXPORT_CSV, {

        pet_id: petId,

        include_assessment: scope.includeAssessment,

      });

    } catch (err) {

      setError(getErrorMessage(err));

    } finally {

      setBusy(false);

    }

  };



  const handleExportPdf = async () => {

    setBusy(true);

    setError(null);

    try {

      const payload = await buildPayload();

      await downloadClinicalReportPdf(payload, `${exportBaseName()}.pdf`);

      trackEvent(AnalyticsEvents.CLINICAL_EXPORT_PDF, {

        pet_id: petId,

        include_assessment: scope.includeAssessment,

      });

    } catch (err) {

      setError(getErrorMessage(err));

    } finally {

      setBusy(false);

    }

  };



  const handleExportPng = async () => {

    setBusy(true);

    setError(null);

    try {

      const payload = await buildPayload();

      await downloadClinicalReportPng(payload, `${exportBaseName()}.png`);

      trackEvent(AnalyticsEvents.CLINICAL_EXPORT_PNG, {

        pet_id: petId,

        include_assessment: scope.includeAssessment,

      });

    } catch (err) {

      setError(getErrorMessage(err));

    } finally {

      setBusy(false);

    }

  };



  return (

    <section className="mt-4 rounded-2xl border border-gray-200 bg-white/90 p-4 shadow-sm">

      <p className="text-xs font-bold text-gray-500">臨床報告導出</p>

      <p className="mt-1 text-[10px] text-gray-400">

        勾選導出範圍後可直接下載 TSV、PDF 或 PNG 圖檔（含每日曲線、常模對比、外部事件與完整就醫指引）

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



      <div className="mt-4 grid grid-cols-3 gap-2">

        <button

          type="button"

          disabled={busy}

          onClick={() => void handleExportCsv()}

          className="rounded-xl border border-gray-200 bg-gray-50 py-2.5 text-xs font-bold text-gray-800 hover:bg-gray-100 disabled:opacity-50"

        >

          {busy ? '處理中…' : 'TSV'}

        </button>

        <button

          type="button"

          disabled={busy}

          onClick={() => void handleExportPdf()}

          className="rounded-xl bg-gray-900 py-2.5 text-xs font-bold text-white hover:bg-gray-800 disabled:opacity-50"

        >

          {busy ? '處理中…' : 'PDF'}

        </button>

        <button

          type="button"

          disabled={busy}

          onClick={() => void handleExportPng()}

          className="rounded-xl border border-orange-200 bg-orange-50 py-2.5 text-xs font-bold text-orange-800 hover:bg-orange-100 disabled:opacity-50"

        >

          {busy ? '處理中…' : 'PNG'}

        </button>

      </div>



      {error && (

        <p role="alert" className="mt-2 text-xs text-red-600">

          {error}

        </p>

      )}

    </section>

  );

}

