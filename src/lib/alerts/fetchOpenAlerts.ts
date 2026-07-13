import type { SupabaseClient } from '@supabase/supabase-js';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { AlertEventRow, Database } from '@/types/database';

const REQUEST_TIMEOUT_MS = 10_000;

const OPEN_ALERTS_LIMIT = 20;

export async function fetchOpenAlerts(
  supabase: SupabaseClient<Database>,
  petId: string,
  limit = OPEN_ALERTS_LIMIT,
): Promise<AlertEventRow[]> {
  try {
    const { data, error } = await withTimeout(
      supabase
        .from('alert_event')
        .select('*')
        .eq('pet_id', petId)
        .eq('status', 'open')
        .order('triggered_at', { ascending: false })
        .limit(limit),
      REQUEST_TIMEOUT_MS,
      '讀取預警逾時',
    );

    if (error) throw error;
    return data ?? [];
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法讀取異常預警'));
  }
}

export async function fetchAlertById(
  supabase: SupabaseClient<Database>,
  alertId: string,
): Promise<AlertEventRow | null> {
  try {
    const { data, error } = await withTimeout(
      supabase.from('alert_event').select('*').eq('id', alertId).maybeSingle(),
      REQUEST_TIMEOUT_MS,
      '讀取預警詳情逾時',
    );

    if (error) throw error;
    return data;
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法讀取預警詳情'));
  }
}

export async function acknowledgeAllOpenAlerts(
  supabase: SupabaseClient<Database>,
  petId: string,
): Promise<number> {
  const open = await fetchOpenAlerts(supabase, petId);
  if (open.length === 0) return 0;

  const now = new Date().toISOString();
  const { error } = await withTimeout(
    supabase
      .from('alert_event')
      .update({ status: 'acknowledged', acknowledged_at: now })
      .eq('pet_id', petId)
      .eq('status', 'open'),
    REQUEST_TIMEOUT_MS,
    '批次更新預警狀態逾時',
  );

  if (error) throw new Error(getErrorMessage(error, '無法批次更新預警狀態'));
  return open.length;
}

export async function acknowledgeAlert(
  supabase: SupabaseClient<Database>,
  alertId: string,
): Promise<void> {
  const { error } = await withTimeout(
    supabase
      .from('alert_event')
      .update({
        status: 'acknowledged',
        acknowledged_at: new Date().toISOString(),
      })
      .eq('id', alertId),
    REQUEST_TIMEOUT_MS,
    '更新預警狀態逾時',
  );

  if (error) throw new Error(getErrorMessage(error, '無法更新預警狀態'));
}
