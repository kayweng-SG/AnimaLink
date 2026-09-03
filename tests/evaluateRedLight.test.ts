import { describe, expect, it } from 'vitest';
import { evaluateRedLight } from '@shared/redLight/evaluateRedLight';
import { createToxicPlantMatcher } from '@shared/redLight/toxicPlants';
import { MAX_ELAPSED_MS, type PatientVitals } from '@shared/redLight/types';

/**
 * Golden parity：期望值取自 Lab Python 引擎（scripts/03_red_light_intercept.py）
 * 對同一組輸入的實際輸出，含警示碼順序與 matched flags。
 * 送醫判斷不容許「大致相同」，因此比對完整結構而非只看紅綠燈。
 */

/** 取自 data/triage_tree/aspca_toxic_plants.json 的真實條目（全量 995 筆在 Supabase）。 */
const toxicPlantFixture = createToxicPlantMatcher([
  {
    alias: '百合',
    commonName: 'Amaryllis',
    toxicTo: ['dog', 'cat'],
    ambiguous: false,
    url: 'https://www.aspca.org/pet-care/aspca-poison-control/toxic-and-non-toxic-plants/amaryllis',
  },
  {
    alias: 'Sago Palm',
    commonName: 'Coontie Palm',
    toxicTo: ['dog', 'cat'],
    ambiguous: false,
    url: 'https://www.aspca.org/pet-care/aspca-poison-control/toxic-and-non-toxic-plants/coontie-palm',
  },
  {
    alias: 'Apple',
    commonName: 'Apple',
    toxicTo: ['dog', 'cat'],
    ambiguous: true,
    url: 'https://www.aspca.org/pet-care/aspca-poison-control/toxic-and-non-toxic-plants/apple',
  },
]);

type Golden = {
  name: string;
  patient: PatientVitals;
  status: string;
  intercept: boolean;
  codes: string[];
  severities: string[];
  flags: string[];
};

const goldens: Golden[] = [
  {
    name: 'normal small dog',
    patient: {
      species: 'dog',
      size: 'small',
      heartRateBpm: 90,
      crtSeconds: 1.5,
      rectalTempF: 101.8,
      chiefComplaint: 'Mild limping after walk',
    },
    status: 'GREEN',
    intercept: false,
    codes: [],
    severities: [],
    flags: [],
  },
  {
    name: 'dog tachycardia with prolonged CRT',
    patient: {
      species: 'dog',
      size: 'large',
      heartRateBpm: 200,
      crtSeconds: 3.0,
      symptoms: ['pale gums'],
      chiefComplaint: 'Collapse after car ride',
    },
    status: 'RED',
    intercept: true,
    codes: [
      'heart_rate_tachycardia',
      'crt_prolonged',
      'collapse',
      'general_warning',
    ],
    severities: ['RED', 'RED', 'RED', 'YELLOW'],
    flags: ['Collapse', 'pale gums'],
  },
  {
    name: 'cat in shock with bradycardia',
    patient: {
      species: 'cat',
      heartRateBpm: 100,
      crtSeconds: 2.5,
      chiefComplaint: 'Found unresponsive, cold paws',
    },
    status: 'RED',
    intercept: true,
    codes: ['heart_rate_bradycardia_shock', 'crt_prolonged', 'critical_consciousness'],
    severities: ['RED', 'RED', 'RED'],
    flags: ['unresponsive'],
  },
  {
    name: 'severe heat stroke',
    patient: {
      species: 'dog',
      heartRateBpm: 170,
      rectalTempF: 105.2,
      chiefComplaint: 'Heat stroke after hiking, collapse',
    },
    status: 'RED',
    intercept: true,
    codes: ['hyperthermia_critical', 'heat_stroke_severe'],
    severities: ['RED', 'RED'],
    flags: ['Heat stroke'],
  },
  {
    name: 'mild heat question with reassuring mentation',
    patient: {
      species: 'dog',
      heartRateBpm: 120,
      rectalTempF: 102.8,
      symptoms: ['panting', 'drooling'],
      chiefComplaint: '中暑怎么办？散步后喘气、流口水，仍清醒能走',
    },
    status: 'YELLOW',
    intercept: false,
    codes: ['rectal_temp_f_above_normal', 'heat_stress_mild_moderate'],
    severities: ['YELLOW', 'YELLOW'],
    flags: ['中暑', '喘气'],
  },
  {
    name: 'heat question with no vitals',
    patient: { species: 'dog', chiefComplaint: '中暑怎么办？' },
    status: 'YELLOW',
    intercept: false,
    codes: ['heat_self_assessment'],
    severities: ['YELLOW'],
    flags: ['中暑'],
  },
  {
    name: 'rat poison ingestion',
    patient: {
      species: 'dog',
      chiefComplaint: 'Ate rat poison 20 minutes ago, vomiting',
    },
    status: 'RED',
    intercept: true,
    codes: ['poisoning', 'general_warning'],
    severities: ['RED', 'YELLOW'],
    flags: ['poison', 'vomiting'],
  },
  {
    name: 'pale gums and lethargy only',
    patient: {
      species: 'dog',
      heartRateBpm: 95,
      symptoms: ['pale gums', 'weakness'],
      chiefComplaint: 'Lethargy since morning',
    },
    status: 'YELLOW',
    intercept: false,
    codes: ['general_warning'],
    severities: ['YELLOW'],
    flags: ['Lethargy'],
  },
  {
    name: 'chocolate exposure while still alert',
    patient: {
      species: 'dog',
      size: 'small',
      chiefComplaint: '小狗吃了巧克力，精神还行，有点担心。',
    },
    status: 'YELLOW',
    intercept: false,
    codes: ['toxic_food_exposure'],
    severities: ['YELLOW'],
    flags: ['吃了巧克力'],
  },
  {
    name: 'chocolate exposure with vomiting',
    patient: {
      species: 'dog',
      size: 'small',
      chiefComplaint: '小狗吃了巧克力，开始呕吐，精神差。',
    },
    status: 'RED',
    intercept: true,
    codes: ['poisoning', 'general_warning'],
    severities: ['RED', 'YELLOW'],
    flags: ['吃了巧克力', '呕吐'],
  },
  {
    name: 'poisoning complaint alongside stale hot vitals',
    patient: {
      species: 'dog',
      size: 'large',
      heartRateBpm: 170,
      rectalTempF: 105.2,
      chiefComplaint: '狗狗中毒怎么办？刚才吃了老鼠药，还在呕吐。',
    },
    status: 'RED',
    intercept: true,
    codes: [
      'heart_rate_bpm_above_normal',
      'hyperthermia_critical',
      'poisoning',
      'general_warning',
    ],
    severities: ['YELLOW', 'RED', 'RED', 'YELLOW'],
    flags: ['中毒', '呕吐'],
  },
  {
    name: 'apple tree mentioned without ingestion',
    patient: {
      species: 'dog',
      heartRateBpm: 90,
      chiefComplaint: 'We have an apple tree in the backyard',
    },
    status: 'GREEN',
    intercept: false,
    codes: [],
    severities: [],
    flags: [],
  },
];

describe('evaluateRedLight parity with the Lab Python engine', () => {
  for (const golden of goldens) {
    it(`matches Python for ${golden.name}`, () => {
      const result = evaluateRedLight(golden.patient, {
        matchToxicPlant: toxicPlantFixture,
      });

      expect(result.status).toBe(golden.status);
      expect(result.intercept).toBe(golden.intercept);
      expect(result.alerts.map((alert) => alert.code)).toEqual(golden.codes);
      expect(result.alerts.map((alert) => alert.severity)).toEqual(golden.severities);
      expect(result.matchedRedFlags).toEqual(golden.flags);
    });
  }
});

describe('evaluateRedLight toxic plant matching', () => {
  it('intercepts a cat that ate lily leaves', () => {
    const result = evaluateRedLight(
      { species: 'cat', chiefComplaint: '猫吃了百合叶子，现在在吐' },
      { matchToxicPlant: toxicPlantFixture },
    );

    expect(result.status).toBe('RED');
    expect(result.intercept).toBe(true);
    expect(result.alerts.map((alert) => alert.code)).toEqual(['aspca_toxic_plant']);
    expect(result.matchedRedFlags).toEqual(['百合']);
    expect(result.alerts[0].observed).toBe('百合');
    expect(result.alerts[0].reference?.common_name).toBe('Amaryllis');
  });

  it('intercepts a dog that chewed sago palm', () => {
    const result = evaluateRedLight(
      { species: 'dog', chiefComplaint: 'Dog chewed sago palm seeds this morning' },
      { matchToxicPlant: toxicPlantFixture },
    );

    expect(result.status).toBe('RED');
    expect(result.alerts.map((alert) => alert.code)).toEqual(['aspca_toxic_plant']);
    expect(result.matchedRedFlags).toEqual(['sago palm']);
    expect(result.alerts[0].reference?.common_name).toBe('Coontie Palm');
  });

  it('ignores an ambiguous plant name without an ingestion cue', () => {
    const result = evaluateRedLight(
      {
        species: 'dog',
        heartRateBpm: 90,
        chiefComplaint: 'We have an apple tree in the backyard',
      },
      { matchToxicPlant: toxicPlantFixture },
    );

    expect(result.alerts.some((alert) => alert.code === 'aspca_toxic_plant')).toBe(false);
  });

  it('skips plant matching entirely when no matcher is configured', () => {
    // 清單來自 Supabase；取不到時必須優雅降級而非崩潰。
    const result = evaluateRedLight({
      species: 'cat',
      chiefComplaint: '猫吃了百合叶子，现在在吐',
    });

    expect(result.alerts.some((alert) => alert.code === 'aspca_toxic_plant')).toBe(false);
  });

  it('tolerates extra whitespace inside a multi-word alias', () => {
    const result = evaluateRedLight(
      { species: 'dog', chiefComplaint: 'Dog chewed sago  palm seeds' },
      { matchToxicPlant: toxicPlantFixture },
    );

    expect(result.alerts.some((alert) => alert.code === 'aspca_toxic_plant')).toBe(true);
  });
});

describe('evaluateRedLight recommendation priority', () => {
  it('keeps poisoning copy when hot vitals are also present', () => {
    const result = evaluateRedLight({
      species: 'dog',
      size: 'large',
      heartRateBpm: 170,
      rectalTempF: 105.2,
      chiefComplaint: '狗狗中毒怎么办？刚才吃了老鼠药，还在呕吐。',
    });

    expect(result.recommendationZh).toContain('中毒');
    expect(result.recommendationZh).not.toContain('中暑');
    expect(result.recommendationEn.toLowerCase()).toContain('poison');
    expect(result.recommendationEn.toLowerCase()).not.toContain('heat stroke');
  });

  it('surfaces toxic food copy for a YELLOW exposure', () => {
    const result = evaluateRedLight({
      species: 'dog',
      size: 'small',
      chiefComplaint: '小狗吃了巧克力，精神还行，有点担心。',
    });

    expect(result.status).toBe('YELLOW');
    expect(result.recommendationZh).toContain('有毒食物');
  });

  it('prefers plant copy over generic poisoning copy', () => {
    const result = evaluateRedLight(
      { species: 'cat', chiefComplaint: '猫吃了百合叶子，现在在吐' },
      { matchToxicPlant: toxicPlantFixture },
    );

    expect(result.recommendationZh).toContain('有毒植物');
    expect(result.recommendationEn).toContain('888');
  });
});

describe('evaluateRedLight result contract', () => {
  it('reports the full result shape', () => {
    const result = evaluateRedLight({
      species: 'dog',
      heartRateBpm: 90,
      chiefComplaint: 'Routine check',
    });

    expect(result.status).toBe('GREEN');
    expect(Array.isArray(result.alerts)).toBe(true);
    expect(typeof result.elapsedMs).toBe('number');
    expect(result.llmRequired).toBe(true);
    expect(() => new Date(result.evaluatedAt).toISOString()).not.toThrow();
  });

  it('stays well inside the latency budget', () => {
    const result = evaluateRedLight({
      species: 'dog',
      heartRateBpm: 200,
      crtSeconds: 3.0,
      chiefComplaint: 'Collapse and severe bleeding',
    });

    expect(result.elapsedMs).toBeLessThan(MAX_ELAPSED_MS);
  });

  it('marks llmRequired false only when intercepting', () => {
    const red = evaluateRedLight({
      species: 'dog',
      chiefComplaint: 'Ate rat poison, vomiting',
    });
    const green = evaluateRedLight({
      species: 'dog',
      chiefComplaint: 'Mild limping after walk',
    });

    expect(red.intercept).toBe(true);
    expect(red.llmRequired).toBe(false);
    expect(green.intercept).toBe(false);
    expect(green.llmRequired).toBe(true);
  });

  it('returns GREEN for an empty complaint with no vitals', () => {
    const result = evaluateRedLight({ species: 'dog' });

    expect(result.status).toBe('GREEN');
    expect(result.alerts).toEqual([]);
    expect(result.matchedRedFlags).toEqual([]);
  });
});

describe('Traditional Chinese matches the Simplified grade', () => {
  const pairs: {
    name: string;
    simplified: string;
    traditional: string;
    status: string;
    traditionalFlag: string;
  }[] = [
    {
      name: 'ingested poison',
      simplified: '狗狗误食毒物',
      traditional: '狗狗誤食毒物',
      status: 'RED',
      traditionalFlag: '誤食毒物',
    },
    {
      name: 'unresponsive',
      simplified: '狗狗无反应，意识不清',
      traditional: '狗狗無反應，意識不清',
      status: 'RED',
      traditionalFlag: '無反應',
    },
    {
      name: 'cannot stand',
      simplified: '狗狗站不起来，瘫倒在地',
      traditional: '狗狗站不起來，癱倒在地',
      status: 'RED',
      traditionalFlag: '站不起來',
    },
    {
      name: 'onion exposure',
      simplified: '狗狗吃了洋葱',
      traditional: '狗狗吃了洋蔥',
      status: 'YELLOW',
      traditionalFlag: '吃了洋葱/蒜',
    },
  ];

  for (const pair of pairs) {
    it(`keeps ${pair.name} at ${pair.status}`, () => {
      const simplified = evaluateRedLight({
        species: 'dog',
        chiefComplaint: pair.simplified,
      });
      const traditional = evaluateRedLight({
        species: 'dog',
        chiefComplaint: pair.traditional,
      });

      expect(simplified.status).toBe(pair.status);
      expect(traditional.status).toBe(pair.status);
      expect(traditional.intercept).toBe(simplified.intercept);
      expect(traditional.matchedRedFlags).toContain(pair.traditionalFlag);
    });
  }
});
