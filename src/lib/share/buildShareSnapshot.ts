import type { SupabaseClient } from '@supabase/supabase-js';
import { computeLifeStage } from '@/lib/alerts/computeLifeStage';
import { buildAssessmentShareSummary } from '@/lib/share/buildAssessmentShareSummary';
import { buildBenchmarkShareSummary } from '@/lib/share/buildBenchmarkShareSummary';
import { buildBehaviorShareSummary } from '@/lib/share/buildBehaviorShareSummary';
import { composeShareStatusDescription } from '@/lib/share/composeShareStatusDescription';
import type { ShareScope, ShareSnapshotPayload } from '@/lib/share/shareTypes';
import { EXTERNAL_EVENT_TYPE_LABELS } from '@/lib/trends/fetchExternalEvents';
import { fetchExternalEvents } from '@/lib/trends/fetchExternalEvents';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { withTimeout } from '@/lib/utils/withTimeout';
import type { Database, PetProfileRow } from '@/types/database';

const REQUEST_TIMEOUT_MS = 15_000;

/**
 * 依使用者勾選範圍組裝 JSON 快照（一次性，不即時查庫）。
 */
export async function buildShareSnapshot(
  supabase: SupabaseClient<Database>,
  pet: PetProfileRow,
  scope: ShareScope,
  ownerDisplayName?: string | null,
): Promise<ShareSnapshotPayload> {
  try {
    const payload: ShareSnapshotPayload = {
      version: 3,
      generatedAt: new Date().toISOString(),
      pet: null,
      assessment: null,
      behaviorSummary: null,
      statusDescription: null,
      externalEvents: null,
      benchmark: null,
      alerts: null,
      owner: null,
    };

    if (scope.includePetProfile) {
      payload.pet = {
        name: pet.name,
        breedLabel: pet.breed_name_zh ?? null,
        lifeStage: computeLifeStage(pet.birth_date),
        species: pet.species ?? 'dog',
        birthDate: pet.birth_date ?? null,
        currentWeightKg: pet.current_weight ?? null,
      };
    }

    if (scope.includeAssessment) {
      payload.assessment = await buildAssessmentShareSummary(supabase, pet.id);
    }

    if (scope.includeBehaviorSummary) {
      payload.behaviorSummary = await buildBehaviorShareSummary(
        supabase,
        pet.id,
        scope,
      );
    }

    if (scope.includeExternalEvents) {
      try {
        const events = await fetchExternalEvents(
          supabase,
          pet.id,
          scope.dateRangeStart,
          scope.dateRangeEnd,
        );
        payload.externalEvents = events.map((event) => ({
          eventDate: event.event_date,
          eventType: event.event_type,
          eventTypeLabel:
            EXTERNAL_EVENT_TYPE_LABELS[event.event_type] ?? event.event_type,
          note: event.note,
        }));
      } catch {
        payload.externalEvents = [];
      }
    }

    if (scope.includeBenchmark) {
      try {
        payload.benchmark = await buildBenchmarkShareSummary(
          supabase,
          pet.id,
          pet.birth_date,
          pet.current_weight,
          pet.breed_name_zh,
        );
      } catch {
        payload.benchmark = null;
      }
    }

    let openAlertCount = 0;

    if (scope.includeAlerts) {
      const { data, error } = await withTimeout(
        supabase
          .from('alert_event')
          .select(
            'metric_key, severity, guidance_title, guidance_body, triggered_at, delta_percent, baseline_value, current_value',
          )
          .eq('pet_id', pet.id)
          .gte('triggered_at', `${scope.dateRangeStart}T00:00:00`)
          .lte('triggered_at', `${scope.dateRangeEnd}T23:59:59`)
          .order('triggered_at', { ascending: false })
          .limit(10),
        REQUEST_TIMEOUT_MS,
        '讀取預警摘要逾時',
      );

      if (error) throw error;

      const alerts =
        data?.map((row) => ({
          metricKey: row.metric_key,
          severity: row.severity,
          guidanceTitle: row.guidance_title ?? null,
          guidanceBody: row.guidance_body ?? null,
          triggeredAt: row.triggered_at ?? '',
          deltaPercent: row.delta_percent ?? null,
          baselineValue: row.baseline_value ?? null,
          currentValue: row.current_value ?? null,
        })) ?? [];

      payload.alerts = alerts;
      openAlertCount = alerts.length;
    }

    if (scope.includeOwnerInfo && ownerDisplayName) {
      payload.owner = { displayName: ownerDisplayName };
    }

    payload.statusDescription = composeShareStatusDescription({
      pet: payload.pet,
      assessment: payload.assessment,
      behavior: payload.behaviorSummary,
      openAlertCount,
      externalEventCount: payload.externalEvents?.length ?? 0,
      benchmark: payload.benchmark,
    });

    return payload;
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法組裝分享快照'));
  }
}
