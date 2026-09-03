/**
 * Merck/MSD 急症參考值（移植自 data/triage_tree/merck_red_light_metrics.json）。
 *
 * 原 JSON 22KB，但其中 red_flag_indicators 是爬蟲抓下的散文、引擎從未使用，
 * 實際只有這 10 條指標有作用，因此內聯成帶型別的常數而非打包整份 JSON。
 */

export type TriageMetric = {
  id: string;
  metric: string;
  species?: string;
  size?: string;
  severity?: string;
  min?: number;
  max?: number;
  threshold?: number;
  sourceTitle: string;
  sourceUrl: string;
};

const TRIAGE_SOURCE = {
  initialTriage: {
    title: 'Initial Triage and Resuscitation of Small Animal Emergency Patients',
    url: 'https://www.msdvetmanual.com/emergency-medicine-and-critical-care/evaluation-and-initial-treatment-of-small-animal-emergency-patients/initial-triage-and-resuscitation-of-small-animal-emergency-patients',
  },
  ownerEmergency: {
    title: 'What to Do in a Dog or Cat Emergency',
    url: 'https://www.msdvetmanual.com/special-pet-topics/emergencies/what-to-do-in-a-dog-or-cat-emergency',
  },
} as const;

export const TRIAGE_METRICS: readonly TriageMetric[] = [
  {
    id: 'heart_rate_small_dog_normal_bpm',
    species: 'dog',
    size: 'small',
    metric: 'heart_rate_bpm',
    min: 70,
    max: 120,
    sourceTitle: TRIAGE_SOURCE.initialTriage.title,
    sourceUrl: TRIAGE_SOURCE.initialTriage.url,
  },
  {
    id: 'heart_rate_large_dog_normal_bpm',
    species: 'dog',
    size: 'large',
    metric: 'heart_rate_bpm',
    min: 60,
    max: 120,
    sourceTitle: TRIAGE_SOURCE.initialTriage.title,
    sourceUrl: TRIAGE_SOURCE.initialTriage.url,
  },
  {
    id: 'heart_rate_cat_normal_bpm',
    species: 'cat',
    metric: 'heart_rate_bpm',
    min: 150,
    max: 220,
    sourceTitle: TRIAGE_SOURCE.initialTriage.title,
    sourceUrl: TRIAGE_SOURCE.initialTriage.url,
  },
  {
    id: 'heart_rate_dog_tachycardia_bpm',
    species: 'dog',
    metric: 'heart_rate_bpm',
    severity: 'tachycardia',
    threshold: 180,
    sourceTitle: TRIAGE_SOURCE.initialTriage.title,
    sourceUrl: TRIAGE_SOURCE.initialTriage.url,
  },
  {
    id: 'crt_normal_seconds',
    metric: 'crt_seconds',
    severity: 'normal',
    min: 1.0,
    max: 2.0,
    sourceTitle: TRIAGE_SOURCE.initialTriage.title,
    sourceUrl: TRIAGE_SOURCE.initialTriage.url,
  },
  {
    id: 'map_low_normal_mmhg',
    metric: 'map_mmhg',
    severity: 'low_normal',
    min: 60,
    max: 80,
    sourceTitle: TRIAGE_SOURCE.initialTriage.title,
    sourceUrl: TRIAGE_SOURCE.initialTriage.url,
  },
  {
    id: 'map_high_normal_mmhg',
    metric: 'map_mmhg',
    severity: 'high_normal',
    min: 80,
    max: 100,
    sourceTitle: TRIAGE_SOURCE.initialTriage.title,
    sourceUrl: TRIAGE_SOURCE.initialTriage.url,
  },
  {
    id: 'hypothermia_rewarm_c',
    metric: 'rectal_temp_c',
    severity: 'rewarm_until_above',
    threshold: 36.5,
    sourceTitle: TRIAGE_SOURCE.initialTriage.title,
    sourceUrl: TRIAGE_SOURCE.initialTriage.url,
  },
  {
    id: 'rectal_temp_dog_cat_f',
    species: 'dog_cat',
    metric: 'rectal_temp_f',
    severity: 'normal',
    min: 101.5,
    max: 102.0,
    sourceTitle: TRIAGE_SOURCE.ownerEmergency.title,
    sourceUrl: TRIAGE_SOURCE.ownerEmergency.url,
  },
  {
    id: 'cpr_compression_rate',
    metric: 'cpr_compressions_per_min',
    min: 100,
    max: 120,
    sourceTitle: TRIAGE_SOURCE.ownerEmergency.title,
    sourceUrl: TRIAGE_SOURCE.ownerEmergency.url,
  },
] as const;

const METRICS_BY_ID: ReadonlyMap<string, TriageMetric> = new Map(
  TRIAGE_METRICS.map((metric) => [metric.id, metric]),
);

export function getMetric(id: string | null | undefined): TriageMetric | undefined {
  return id ? METRICS_BY_ID.get(id) : undefined;
}
