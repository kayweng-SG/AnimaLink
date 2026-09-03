import type { TriageAlert, TriageStatus } from './types.ts';

/**
 * 分流文案（移植自 03_red_light_intercept.py 的 _recommendation）。
 *
 * RED 文案優先序：毒物 > 呼吸 > 出血 > 抽搐/意識 > 中暑 > 通用。
 * 單純體徵的高溫不得蓋掉明確的中毒主訴——UI 常沿用上一次的中暑體徵，
 * 若讓體溫贏走文案，飼主會拿到「降溫」指引而錯過催吐禁忌與毒物攜帶提醒。
 */

const HEAT_CODES = new Set([
  'heat_stroke_severe',
  'heat_stress_mild_moderate',
  'heat_self_assessment',
  'hyperthermia_critical',
  'hyperthermia_critical_c',
  'hyperthermia_moderate',
  'hyperthermia_moderate_c',
]);

const POISON_CODES = new Set(['poisoning', 'aspca_toxic_plant', 'snakebite']);

export type Recommendation = { zh: string; en: string };

export function composeRecommendation(
  status: TriageStatus,
  alerts: readonly TriageAlert[],
): Recommendation {
  const codes = new Set(alerts.map((alert) => alert.code));
  const hasAny = (group: Set<string>): boolean =>
    Array.from(codes).some((code) => group.has(code));

  const heatRelated = hasAny(HEAT_CODES);
  const poisonRelated = hasAny(POISON_CODES);
  const toxicPlant = codes.has('aspca_toxic_plant');
  const seizureRelated = codes.has('seizure') || codes.has('critical_consciousness');
  const bleedRelated = codes.has('severe_bleeding');
  const airwayRelated = codes.has('respiratory_distress');

  if (status === 'RED') {
    if (toxicPlant) {
      return {
        zh:
          'RED — 疑似 ASPCA 名录有毒植物暴露：立即送急诊，并尽量带上植物样本/照片。' +
          '可同时联系 ASPCA Animal Poison Control（888-426-4435）。不要等待 AI 建议。',
        en:
          'RED — Suspected ASPCA-listed toxic plant exposure: seek emergency care now. ' +
          'Bring a plant sample/photo if safe. You may also contact ASPCA Animal Poison ' +
          'Control at (888) 426-4435. Do not wait for AI advice.',
      };
    }
    if (poisonRelated) {
      return {
        zh:
          'RED — 疑似中毒/毒物暴露：立即送兽医急诊。尽量带上毒物包装、剩余物或呕吐物样本；' +
          '途中稳住气道、呼吸与循环。未经兽医指示不要自行催吐或乱用药。不要等待 AI 建议。',
        en:
          'RED — Suspected poisoning/toxin exposure: seek emergency veterinary care now. ' +
          'Bring packaging, remnants, or vomit sample if safe. Stabilize ABC in transit. ' +
          'Do not induce vomiting or give remedies unless a veterinarian instructs. ' +
          'Do not wait for AI advice.',
      };
    }
    if (airwayRelated) {
      return {
        zh: 'RED — 呼吸窘迫：立即送急诊，保持气道通畅，避免强行喂食喂水。不要等待 AI 建议。',
        en:
          'RED — Respiratory distress: seek emergency care now. Keep the airway clear; ' +
          'do not force food or water. Do not wait for AI advice.',
      };
    }
    if (bleedRelated) {
      return {
        zh: 'RED — 严重出血：立即送急诊；可用干净敷料轻压止血，途中注意保温。不要等待 AI 建议。',
        en:
          'RED — Severe bleeding: seek emergency care now. Apply gentle pressure with a ' +
          'clean dressing and keep the animal warm in transit. Do not wait for AI advice.',
      };
    }
    if (seizureRelated) {
      return {
        zh:
          'RED — 抽搐/意识改变：立即送急诊。保护周围避免二次伤害，不要强塞物品入口。' +
          '不要等待 AI 建议。',
        en:
          'RED — Seizure / altered consciousness: seek emergency care now. Protect from ' +
          'injury; do not put objects in the mouth. Do not wait for AI advice.',
      };
    }
    if (heatRelated) {
      return {
        zh:
          'RED — 重度中暑/严重过热：立即送急诊。途中移至阴凉、用室温水打湿身体、' +
          '加强通风；勿投冰水强灌。不要等待 AI 建议。',
        en:
          'RED — Severe heat stroke / critical hyperthermia: seek emergency care now. ' +
          'Move to shade, wet the coat with room-temperature water, increase airflow; ' +
          'do not force ice water. Do not wait for AI advice.',
      };
    }
    return {
      zh: 'RED — 紧急：请立即送兽医急诊。先稳住气道、呼吸、循环（ABC），不要等待 AI 分诊。',
      en:
        'RED LIGHT: Immediate emergency veterinary care. Do not wait for LLM triage. ' +
        'Stabilize ABC (airway, breathing, circulation) and transport to clinic now.',
    };
  }

  if (status === 'YELLOW') {
    if (codes.has('toxic_food_exposure')) {
      return {
        zh:
          'YELLOW — 疑似误食有毒食物：尽快联系兽医评估剂量与处置；' +
          '即使目前精神还行也需密切观察（症状可能迟发）。' +
          '出现呕吐、抽搐、虚脱、呼吸困难或精神变差 → 立即升级为 RED 送急诊。' +
          '可继续查看知识库建议。',
        en:
          'YELLOW — Suspected toxic food exposure: contact a veterinarian soon about dose ' +
          'and next steps. Monitor closely even if currently alert (signs can be delayed). ' +
          'Escalate to RED emergency if vomiting, seizure, collapse, breathing trouble, ' +
          'or mentation worsens. Knowledge-base advice may follow.',
      };
    }
    if (heatRelated && !poisonRelated) {
      return {
        zh:
          'YELLOW — 疑似轻/中度热应激：先自行确认（体温、神志、是否虚脱）。' +
          '仍清醒可走、牙龈粉红、体温 <104°F → 阴凉、室温水降温、少量饮水、持续观察。' +
          '若出现虚脱、昏迷、抽搐或体温 ≥104°F → 立即升级为 RED 送医。' +
          '可继续查看知识库降温建议。',
        en:
          'YELLOW — Possible mild/moderate heat stress: self-check temperature, ' +
          'consciousness, and collapse. If still responsive, pink gums, temp <104°F → ' +
          'shade, room-temp water cooling, small sips of water, monitor closely. ' +
          'If collapse, coma, seizure, or temp ≥104°F → escalate to RED emergency. ' +
          'Knowledge-base cooling advice may follow.',
      };
    }
    return {
      zh: 'YELLOW — 建议尽快就医评估，持续观察；可继续 AI 辅助分诊，但随时准备升级。',
      en:
        'YELLOW: Urgent veterinary evaluation recommended. Monitor closely; ' +
        'LLM-assisted triage may proceed but escalation should remain available.',
    };
  }

  return {
    zh: 'GREEN — 依目前提供的体征/症状，未见立即红灯触发，可进行常规知识库分诊。',
    en:
      'GREEN: No immediate red-light triggers detected from supplied vitals/symptoms. ' +
      'Safe to proceed with standard LLM-assisted triage.',
  };
}
