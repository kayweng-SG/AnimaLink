import { C_BARQ_SCORING_QUESTIONS } from '@/data/cBarqQuestions';
import { applyScenarioOptionToAccumulator } from '@/lib/assessment/applyScenarioSignals';
import { createEmptyAccumulator } from '@/lib/cBarqScoring';

/** Mega 基準：友善、活力、低攻擊恐懼的情境作答組合 */
const MEGA_SCENARIO_ANSWERS: Record<string, 'A' | 'B' | 'C' | 'D'> = {
  q_doorbell: 'B',
  q_dog_park: 'A',
  q_resource: 'C',
  q_departure: 'D',
  q_follow_owner: 'B',
  q_training: 'A',
  q_noise: 'C',
  q_stranger_pet: 'A',
  q_visitor_dog: 'B',
  q_grooming: 'D',
  q_chase: 'C',
  q_rivalry: 'C',
  q_morning_energy: 'B',
  q_walk_distraction: 'C',
};

export function buildMegaScenarioAccumulator() {
  let acc = createEmptyAccumulator();
  for (const question of C_BARQ_SCORING_QUESTIONS) {
    const key = MEGA_SCENARIO_ANSWERS[question.id];
    if (!key) continue;
    const option = question.options.find((o) => o.key === key);
    if (option?.signals) {
      acc = applyScenarioOptionToAccumulator(acc, option.signals);
    }
  }
  return acc;
}
