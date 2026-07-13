import type { BehaviorObservationRow } from '@/types/database';
import { resolveEffectiveRating } from '@/lib/behavior/resolveEffectiveRating';

const SOURCE_PRIORITY: Record<string, number> = {
  human_verified: 100,
  manual: 40,
  iot: 30,
  assessment: 20,
  ai_inferred: 10,
};

export type ResolvedEffectiveHourly = {
  petId: string;
  recordHour: string;
  recordDate: string;
  metricKey: string;
  effectiveValueNumeric: number | null;
  effectiveValueRating: number | null;
  winningSource: string;
  winningObservationId: string;
};

function observationSource(obs: BehaviorObservationRow): string {
  if (obs.verification_status === 'human_verified') return 'human_verified';
  return obs.data_source ?? 'manual';
}

/** 同 pet × hour × metric 的有效值解析（純規則，禁止 LLM） */
export function resolveEffectiveHourlyGroup(
  observations: BehaviorObservationRow[],
): ResolvedEffectiveHourly | null {
  const active = observations.filter(
    (o) => o.verification_status !== 'superseded' && o.delete_date == null,
  );
  if (active.length === 0) return null;

  const sorted = [...active].sort((a, b) => {
    const priA = SOURCE_PRIORITY[observationSource(a)] ?? 0;
    const priB = SOURCE_PRIORITY[observationSource(b)] ?? 0;
    if (priB !== priA) return priB - priA;
    return (
      new Date(b.observed_at ?? 0).getTime() -
      new Date(a.observed_at ?? 0).getTime()
    );
  });

  const winner = sorted[0];
  const rating = resolveEffectiveRating(winner);

  return {
    petId: winner.pet_id,
    recordHour: winner.record_hour,
    recordDate: winner.record_date,
    metricKey: winner.metric_key,
    effectiveValueNumeric: winner.value_numeric ?? null,
    effectiveValueRating: rating,
    winningSource: observationSource(winner),
    winningObservationId: winner.id,
  };
}

export function groupObservationsByHourMetric(
  observations: BehaviorObservationRow[],
): Map<string, BehaviorObservationRow[]> {
  const map = new Map<string, BehaviorObservationRow[]>();
  for (const obs of observations) {
    const key = `${obs.record_hour}|${obs.metric_key}`;
    const list = map.get(key) ?? [];
    list.push(obs);
    map.set(key, list);
  }
  return map;
}
