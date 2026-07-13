import type { AssessmentDetail } from '@/lib/assessment/assessmentHistoryTypes';
import { C_BARQ_DIMENSION_LABEL_ZH, type CBarqDimensionKey } from '@/data/cBarqDimensions';
import { normalizeCBarqDimensions } from '@/lib/cBarqScoring';
import { RADAR_LABEL_ZH, type RadarDimensions } from '@/lib/mapCBarqToRadar';

export type AssessmentCompareProfileRow = {
  key: string;
  label: string;
  values: number[];
};

export function buildAssessmentCompareProfileRows(
  items: AssessmentDetail[],
): AssessmentCompareProfileRow[] {
  if (items.length === 0) return [];

  const rows: AssessmentCompareProfileRow[] = [];
  const radarKeys = Object.keys(RADAR_LABEL_ZH) as (keyof RadarDimensions)[];

  for (const key of radarKeys) {
    const values = items.map((item) => item.radar?.[key] ?? null);
    if (values.every((value) => value == null)) continue;
    rows.push({
      key,
      label: RADAR_LABEL_ZH[key],
      values: values.map((value) => value ?? 0),
    });
  }

  const dimensionKeys = Object.keys(
    C_BARQ_DIMENSION_LABEL_ZH,
  ) as CBarqDimensionKey[];

  for (const key of dimensionKeys) {
    const values = items.map((item) => {
      if (!item.assessmentResult) return null;
      return normalizeCBarqDimensions(item.assessmentResult.dimensions)[key];
    });
    if (values.every((value) => value == null)) continue;
    rows.push({
      key,
      label: C_BARQ_DIMENSION_LABEL_ZH[key],
      values: values.map((value) => value ?? 0),
    });
  }

  return rows;
}

export function profileRowLabels(rows: AssessmentCompareProfileRow[]): string[] {
  return rows.map((row) => row.label);
}
