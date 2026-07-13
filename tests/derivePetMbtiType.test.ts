import { describe, expect, it } from 'vitest';
import { composeCBarqReportSummary } from '@/lib/assessment/composeCBarqReportSummary';
import {
  computePetMbtiAxisScores,
  derivePetMbtiLetters,
} from '@/lib/assessment/computePetMbtiAxisScores';
import { derivePetMbtiFromCBarq } from '@/lib/assessment/derivePetMbtiType';
import { finalizeCBarqScores } from '@/lib/cBarqScoring';
import { PET_MBTI_MATRIX } from '@/data/petMbtiMatrix';
import { buildMegaScenarioAccumulator } from './helpers/buildMegaScenarioAccumulator';

describe('derivePetMbtiFromCBarq — Mega 情境基準', () => {
  it('推導標準 16 型四字母碼', () => {
    const scores = finalizeCBarqScores(buildMegaScenarioAccumulator());
    const result = derivePetMbtiFromCBarq(scores.dimensions);

    expect(result.mbtiType).toMatch(/^[EI][SN][TF][JP]$/);
    expect(result.mbtiType).toBe('ESTP');
    expect(result.letters).toEqual({ ei: 'E', sn: 'S', tf: 'T', jp: 'P' });
  });

  it('四軸分數與字母一致', () => {
    const scores = finalizeCBarqScores(buildMegaScenarioAccumulator());
    const axis = computePetMbtiAxisScores(scores.dimensions);
    const letters = derivePetMbtiLetters(axis);

    expect(letters.ei).toBe(axis.EI >= 6 ? 'E' : 'I');
    expect(letters.sn).toBe(axis.SN >= 6 ? 'S' : 'N');
    expect(letters.tf).toBe(axis.TF >= 6 ? 'F' : 'T');
    expect(letters.jp).toBe(axis.JP >= 6 ? 'J' : 'P');
  });

  it('矩陣含 16 種類型文案', () => {
    expect(Object.keys(PET_MBTI_MATRIX)).toHaveLength(16);
    expect(PET_MBTI_MATRIX.ESFP.titleZh).toBe('陽光開心果');
    expect(PET_MBTI_MATRIX.INFJ.socialVoiceZh).toContain('出門');
  });
});

describe('derivePetMbtiFromCBarq — 邊界案例', () => {
  it('高依附高分離推導 F 軸', () => {
    const scores = finalizeCBarqScores(buildMegaScenarioAccumulator());
    const elevated = {
      ...scores.dimensions,
      separation_related_problems: 9,
      attachment_attention_seeking: 9,
    };
    const result = derivePetMbtiFromCBarq(elevated);
    expect(result.letters.tf).toBe('F');
  });

  it('高攻擊高恐懼環境推導 J 軸', () => {
    const scores = finalizeCBarqScores(buildMegaScenarioAccumulator());
    const elevated = {
      ...scores.dimensions,
      stranger_directed_aggression: 9,
      dog_directed_aggression: 9,
      dog_rivalry: 9,
      nonsocial_fear: 9,
      separation_related_problems: 9,
    };
    const result = derivePetMbtiFromCBarq(elevated);
    expect(result.letters.jp).toBe('J');
  });
});
