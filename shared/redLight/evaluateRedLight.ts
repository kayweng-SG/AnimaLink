import { getMetric, type TriageMetric } from './metrics.ts';
import { normalizeCjkVariants } from './normalizeCjk.ts';
import {
  COLLAPSE_PATTERN,
  CRITICAL_SYMPTOM_PATTERNS,
  HEAT_CONTEXT_PATTERN,
  MILD_HEAT_SIGN_PATTERN,
  TOXIC_FOOD_PATTERNS,
  TOXIC_FOOD_SEVERE_SIGN_PATTERN,
  WARNING_SYMPTOM_PATTERNS,
} from './patterns.ts';
import { composeRecommendation } from './recommendation.ts';
import {
  noToxicPlantMatcher,
  type ToxicPlantMatcher,
} from './toxicPlants.ts';
import {
  MAX_ELAPSED_MS,
  normalizeSize,
  normalizeSpecies,
  type PatientVitals,
  type RedLightResult,
  type TriageAlert,
  type TriageStatus,
} from './types.ts';

/**
 * Red-Light 攔截引擎（移植自 scripts/03_red_light_intercept.py）。
 *
 * 全程傳統規則與閾值，不呼叫 LLM：判錯的代價是該送醫沒送醫，
 * 因此結果必須 100% 可重現且可單元測試。
 */

const HEAT_CRITICAL_NEURO_PATTERN =
  /\b(unconscious|unresponsive|seizure|convuls)\w*\b|(昏迷|无反应|抽搐|癫痫)/i;

const HEAT_RESP_PATTERN =
  /\b(not breathing|difficulty breathing|respiratory distress)\b|(呼吸困难|没呼吸)/i;

function checkRangeViolation(
  value: number,
  metric: TriageMetric,
  belowSeverity: TriageStatus = 'YELLOW',
  aboveSeverity: TriageStatus = 'YELLOW',
): TriageAlert | null {
  const label = metric.metric || metric.id;
  const { min, max } = metric;

  if (min !== undefined && value < min) {
    return {
      severity: belowSeverity,
      code: `${label}_below_normal`,
      message: `${label} ${value} is below reference range (${min}-${max})`,
      metricId: metric.id,
      observed: value,
      reference: { min, max },
    };
  }
  if (max !== undefined && value > max) {
    return {
      severity: aboveSeverity,
      code: `${label}_above_normal`,
      message: `${label} ${value} is above reference range (${min}-${max})`,
      metricId: metric.id,
      observed: value,
      reference: { min, max },
    };
  }
  return null;
}

function selectHeartRateReference(patient: PatientVitals): {
  normal?: TriageMetric;
  tachycardia?: TriageMetric;
} {
  const species = normalizeSpecies(patient.species);
  const size = normalizeSize(patient.size);

  if (species === 'dog') {
    let normalKey: string | null = null;
    if (size === 'small') normalKey = 'heart_rate_small_dog_normal_bpm';
    else if (size === 'large') normalKey = 'heart_rate_large_dog_normal_bpm';
    // 未提供體型時刻意不比對區間：小型與大型犬下限不同，猜錯會製造假警示。
    return {
      normal: getMetric(normalKey),
      tachycardia: getMetric('heart_rate_dog_tachycardia_bpm'),
    };
  }
  if (species === 'cat') {
    return {
      normal: getMetric('heart_rate_cat_normal_bpm'),
      tachycardia: getMetric('heart_rate_cat_normal_bpm'),
    };
  }
  return {};
}

function evaluateVitals(patient: PatientVitals): TriageAlert[] {
  const alerts: TriageAlert[] = [];
  const species = normalizeSpecies(patient.species);

  if (patient.heartRateBpm !== null && patient.heartRateBpm !== undefined) {
    const hr = patient.heartRateBpm;
    const { normal, tachycardia } = selectHeartRateReference(patient);

    if (species === 'dog' && tachycardia?.threshold && hr > tachycardia.threshold) {
      alerts.push({
        severity: 'RED',
        code: 'heart_rate_tachycardia',
        message: `Heart rate ${hr} bpm exceeds dog tachycardia threshold (${tachycardia.threshold} bpm)`,
        metricId: tachycardia.id,
        observed: hr,
        reference: { threshold: tachycardia.threshold },
      });
    } else if (species === 'cat' && hr > 220) {
      alerts.push({
        severity: 'RED',
        code: 'heart_rate_tachycardia',
        message: `Heart rate ${hr} bpm exceeds cat tachycardia threshold (220 bpm)`,
        metricId: 'heart_rate_cat_normal_bpm',
        observed: hr,
        reference: { threshold: 220 },
      });
    } else if (species === 'cat' && hr < 120) {
      alerts.push({
        severity: 'RED',
        code: 'heart_rate_bradycardia_shock',
        message: `Heart rate ${hr} bpm is bradycardic for a cat in possible shock (< 120 bpm)`,
        metricId: 'heart_rate_cat_normal_bpm',
        observed: hr,
        reference: { threshold: 120 },
      });
    } else if (species === 'dog' && hr < 60) {
      alerts.push({
        severity: 'RED',
        code: 'heart_rate_bradycardia',
        message: `Heart rate ${hr} bpm is critically low for a dog (< 60 bpm)`,
        metricId: normal?.id ?? null,
        observed: hr,
        reference: { threshold: 60 },
      });
    } else if (normal) {
      const violation = checkRangeViolation(hr, normal);
      if (violation) alerts.push(violation);
    }
  }

  if (patient.crtSeconds !== null && patient.crtSeconds !== undefined) {
    const crt = patient.crtSeconds;
    const crtMetric = getMetric('crt_normal_seconds');
    if (crt > 2.0) {
      alerts.push({
        severity: 'RED',
        code: 'crt_prolonged',
        message: `CRT ${crt}s indicates poor perfusion (> 2s)`,
        metricId: crtMetric?.id ?? null,
        observed: crt,
        reference: { max: 2.0 },
      });
    } else if (crt < 1.0) {
      alerts.push({
        severity: 'YELLOW',
        code: 'crt_hyperdynamic',
        message: `CRT ${crt}s is hyperdynamic (< 1s)`,
        metricId: crtMetric?.id ?? null,
        observed: crt,
        reference: { min: 1.0, max: 2.0 },
      });
    }
  }

  if (patient.rectalTempF !== null && patient.rectalTempF !== undefined) {
    const tempF = patient.rectalTempF;
    const tempMetric = getMetric('rectal_temp_dog_cat_f');
    if (tempF >= 104.0) {
      alerts.push({
        severity: 'RED',
        code: 'hyperthermia_critical',
        message: `Rectal temperature ${tempF}°F indicates severe hyperthermia (>= 104°F). Seek emergency care now.`,
        metricId: tempMetric?.id ?? null,
        observed: tempF,
        reference: { critical_threshold_f: 104.0 },
      });
    } else if (tempF >= 103.0) {
      alerts.push({
        severity: 'YELLOW',
        code: 'hyperthermia_moderate',
        message: `Rectal temperature ${tempF}°F is elevated (103–104°F). Begin cooling and reassess severity signs.`,
        metricId: tempMetric?.id ?? null,
        observed: tempF,
        reference: { moderate_threshold_f: 103.0 },
      });
    } else if (tempMetric) {
      const violation = checkRangeViolation(tempF, tempMetric);
      if (violation) alerts.push(violation);
    }
  }

  // 攝氏高溫僅在沒有華氏讀數時判定，避免同一次體溫重複告警。
  if (
    patient.rectalTempC !== null &&
    patient.rectalTempC !== undefined &&
    (patient.rectalTempF === null || patient.rectalTempF === undefined)
  ) {
    const tempC = patient.rectalTempC;
    if (tempC >= 40.0) {
      alerts.push({
        severity: 'RED',
        code: 'hyperthermia_critical_c',
        message: `Rectal temperature ${tempC}°C indicates severe hyperthermia (>= 40°C). Seek emergency care now.`,
        observed: tempC,
        reference: { critical_threshold_c: 40.0 },
      });
    } else if (tempC >= 39.5) {
      alerts.push({
        severity: 'YELLOW',
        code: 'hyperthermia_moderate_c',
        message: `Rectal temperature ${tempC}°C is elevated. Begin cooling and reassess severity signs.`,
        observed: tempC,
        reference: { moderate_threshold_c: 39.5 },
      });
    }
  }

  // 低體溫獨立判定：即使已有華氏讀數，攝氏偏低仍需回溫提醒。
  if (patient.rectalTempC !== null && patient.rectalTempC !== undefined) {
    const tempC = patient.rectalTempC;
    const rewarmMetric = getMetric('hypothermia_rewarm_c');
    const threshold = rewarmMetric?.threshold ?? 36.5;
    if (tempC <= threshold) {
      alerts.push({
        severity: 'YELLOW',
        code: 'hypothermia_rewarm_needed',
        message: `Rectal temperature ${tempC}°C is at/below rewarming target (> ${threshold}°C)`,
        metricId: rewarmMetric?.id ?? null,
        observed: tempC,
        reference: { threshold },
      });
    }
  }

  if (patient.mapMmhg !== null && patient.mapMmhg !== undefined) {
    const mapValue = patient.mapMmhg;
    if (mapValue < 60) {
      const lowMetric = getMetric('map_low_normal_mmhg');
      alerts.push({
        severity: 'RED',
        code: 'map_hypotension',
        message: `Mean arterial pressure ${mapValue} mmHg indicates hypotension (< 60)`,
        metricId: lowMetric?.id ?? null,
        observed: mapValue,
        reference: { min: 60 },
      });
    }
  }

  return alerts;
}

/**
 * 熱傷害自我檢核分級：輕度給建議、重度直接攔截。
 * 重度（RED）：體溫 ≥104°F / ≥40°C，或中暑語境併發虛脫／意識改變／抽搐／呼吸窘迫。
 */
function gradeHeatSeverity(
  patient: PatientVitals,
  text: string,
  originalText: string,
): { alerts: TriageAlert[]; flags: string[] } {
  const heatMatch = HEAT_CONTEXT_PATTERN.exec(text);
  if (!heatMatch) return { alerts: [], flags: [] };

  const phrase = originalText.slice(
    heatMatch.index,
    heatMatch.index + heatMatch[0].length,
  );
  const flags: string[] = [phrase];
  const alerts: TriageAlert[] = [];

  const tempC = patient.rectalTempC ?? null;
  let tempF = patient.rectalTempF ?? null;
  if (tempF === null && tempC !== null) {
    tempF = (tempC * 9.0) / 5.0 + 32.0;
  }

  const hasCollapse = COLLAPSE_PATTERN.test(text);
  const hasCriticalNeuro = HEAT_CRITICAL_NEURO_PATTERN.test(text);
  const hasResp = HEAT_RESP_PATTERN.test(text);
  const severeVitals =
    (tempF !== null && tempF >= 104.0) || (tempC !== null && tempC >= 40.0);

  if (severeVitals || hasCollapse || hasCriticalNeuro || hasResp) {
    const reasons: string[] = [];
    if (severeVitals) reasons.push('critical temperature');
    if (hasCollapse) reasons.push('collapse');
    if (hasCriticalNeuro) reasons.push('altered consciousness/seizure');
    if (hasResp) reasons.push('respiratory distress');
    alerts.push({
      severity: 'RED',
      code: 'heat_stroke_severe',
      message: `Severe heat illness suspected ('${phrase}' + ${reasons.join(', ')}). Cool while transporting to emergency care now.`,
      observed: { temp_f: tempF, reasons },
    });
    return { alerts, flags };
  }

  const mildSigns = MILD_HEAT_SIGN_PATTERN.exec(text);
  const moderateTemp = tempF !== null && tempF >= 102.5;
  if (mildSigns || moderateTemp) {
    const detail: string[] = [];
    if (mildSigns) {
      const mildPhrase = originalText.slice(
        mildSigns.index,
        mildSigns.index + mildSigns[0].length,
      );
      detail.push(mildPhrase);
      flags.push(mildPhrase);
    }
    if (moderateTemp) detail.push(`temp ${tempF}°F`);
    alerts.push({
      severity: 'YELLOW',
      code: 'heat_stress_mild_moderate',
      message:
        `Possible mild/moderate heat stress ('${phrase}'; ${detail.join(', ') || 'no severe signs'}). ` +
        'Self-check: still responsive? walking? pink gums? temp <104°F? ' +
        'If yes → cool, shade, water, monitor. If collapse/coma/temp≥104°F → emergency.',
      observed: { temp_f: tempF, detail },
    });
    return { alerts, flags };
  }

  // 只是詢問中暑、尚無嚴重徵象：引導自我評估，仍允許走 RAG。
  alerts.push({
    severity: 'YELLOW',
    code: 'heat_self_assessment',
    message:
      `Heat-related question ('${phrase}') without severe signs yet. ` +
      'Confirm status: 1) rectal temp 2) consciousness 3) collapse/seizure ' +
      '4) gum color/breathing. Mild panting only → cooling advice. ' +
      'Temp≥104°F / collapse / unconscious → RED emergency.',
    observed: phrase,
  });
  return { alerts, flags };
}

function evaluateSymptoms(
  patient: PatientVitals,
  matchToxicPlant: ToxicPlantMatcher,
): { alerts: TriageAlert[]; matchedFlags: string[] } {
  const originalText = [patient.chiefComplaint ?? '', ...(patient.symptoms ?? [])]
    .join(' ')
    .trim();
  if (!originalText) return { alerts: [], matchedFlags: [] };

  // 樣式全為簡體，先正規化再比對；轉換為 1:1 等長，命中文字仍自原文切出。
  const text = normalizeCjkVariants(originalText);

  /** 依比對位置取回原文，避免把飼主的繁體輸入回報成簡體。 */
  const displayOf = (match: RegExpExecArray): string =>
    originalText.slice(match.index, match.index + match[0].length);

  const alerts: TriageAlert[] = [];
  const matchedFlags: string[] = [];

  for (const { pattern, code } of CRITICAL_SYMPTOM_PATTERNS) {
    const match = pattern.exec(text);
    if (match) {
      const phrase = displayOf(match);
      matchedFlags.push(phrase);
      alerts.push({
        severity: 'RED',
        code,
        message: `Critical symptom detected: '${phrase}'`,
        observed: phrase,
      });
    }
  }

  for (const { pattern, code, label } of TOXIC_FOOD_PATTERNS) {
    if (!pattern.test(text)) continue;
    if (!matchedFlags.includes(label)) matchedFlags.push(label);

    // 單純暴露 → YELLOW；暴露併發嚴重徵象 → RED。
    const severe = TOXIC_FOOD_SEVERE_SIGN_PATTERN.test(text);
    const severity: TriageStatus = severe ? 'RED' : 'YELLOW';
    const alertCode = severe ? 'poisoning' : code;
    const message = severe
      ? `Toxic food exposure with severe signs: '${label}'`
      : `Toxic food exposure without severe signs yet: '${label}'. ` +
        'Seek veterinary advice soon; monitor for delayed signs.';

    const alreadyReported = alerts.some(
      (alert) =>
        (alert.code === 'poisoning' || alert.code === code) && alert.observed === label,
    );
    if (!alreadyReported) {
      alerts.push({ severity, code: alertCode, message, observed: label });
    }
  }

  const heat = gradeHeatSeverity(patient, text, originalText);
  alerts.push(...heat.alerts);
  for (const flag of heat.flags) {
    if (!matchedFlags.includes(flag)) matchedFlags.push(flag);
  }

  // 中暑語境外的虛脫維持 RED；語境內已由熱傷害分級判定，避免重複與降級。
  const collapseMatch = COLLAPSE_PATTERN.exec(text);
  if (collapseMatch && !HEAT_CONTEXT_PATTERN.test(text)) {
    const phrase = displayOf(collapseMatch);
    if (!matchedFlags.includes(phrase)) matchedFlags.push(phrase);
    alerts.push({
      severity: 'RED',
      code: 'collapse',
      message: `Critical symptom detected: '${phrase}'`,
      observed: phrase,
    });
  }

  for (const { pattern, code } of WARNING_SYMPTOM_PATTERNS) {
    const match = pattern.exec(text);
    if (match) {
      const phrase = displayOf(match);
      if (!matchedFlags.includes(phrase)) matchedFlags.push(phrase);
      alerts.push({
        severity: 'YELLOW',
        code,
        message: `Warning symptom detected: '${phrase}'`,
        observed: phrase,
      });
    }
  }

  const toxicHit = matchToxicPlant(text, patient.species);
  if (toxicHit) {
    const phrase = originalText.slice(
      toxicHit.index,
      toxicHit.index + toxicHit.alias.length,
    );
    if (!matchedFlags.includes(phrase)) matchedFlags.push(phrase);
    alerts.push({
      severity: 'RED',
      code: 'aspca_toxic_plant',
      message: `ASPCA toxic plant match: '${phrase}' (listed as ${toxicHit.commonName})`,
      observed: phrase,
      reference: {
        common_name: toxicHit.commonName,
        source: 'ASPCA',
        url: toxicHit.url ?? null,
      },
    });
  }

  return { alerts, matchedFlags };
}

function aggregateStatus(alerts: readonly TriageAlert[]): TriageStatus {
  if (alerts.some((alert) => alert.severity === 'RED')) return 'RED';
  if (alerts.some((alert) => alert.severity === 'YELLOW')) return 'YELLOW';
  return 'GREEN';
}

export type EvaluateRedLightOptions = {
  /** 有毒植物比對器；未提供時跳過該檢查（清單來自 Supabase，非 bundle）。 */
  matchToxicPlant?: ToxicPlantMatcher;
};

/** 執行 Red-Light 檢查。預算 500ms，實際為毫秒級。 */
export function evaluateRedLight(
  patient: PatientVitals,
  options: EvaluateRedLightOptions = {},
): RedLightResult {
  const matchToxicPlant = options.matchToxicPlant ?? noToxicPlantMatcher;
  const start = performance.now();

  const vitalAlerts = evaluateVitals(patient);
  const { alerts: symptomAlerts, matchedFlags } = evaluateSymptoms(
    patient,
    matchToxicPlant,
  );
  const alerts = [...vitalAlerts, ...symptomAlerts];
  const status = aggregateStatus(alerts);
  const intercept = status === 'RED';
  const elapsedMs = performance.now() - start;
  const recommendation = composeRecommendation(status, alerts);

  return {
    status,
    intercept,
    alerts,
    matchedRedFlags: matchedFlags,
    elapsedMs,
    recommendation: recommendation.zh,
    recommendationZh: recommendation.zh,
    recommendationEn: recommendation.en,
    llmRequired: !intercept,
    evaluatedAt: new Date().toISOString(),
  };
}

export { MAX_ELAPSED_MS };
