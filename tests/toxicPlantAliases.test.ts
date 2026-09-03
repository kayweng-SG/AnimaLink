import { describe, expect, it } from 'vitest';
import { evaluateRedLight } from '@shared/redLight/evaluateRedLight';
import { ASPCA_TOXIC_PLANT_ALIASES } from '@shared/redLight/toxicPlantAliases';
import { createToxicPlantMatcher } from '@shared/redLight/toxicPlants';

/**
 * 以全量 995 筆別名對齊 Lab Python 引擎。
 * 比 fixture 更嚴格：命中採「第一個符合者勝出」，995 筆的順序本身就是行為的一部分。
 */

const matchToxicPlant = createToxicPlantMatcher(ASPCA_TOXIC_PLANT_ALIASES);

describe('ASPCA_TOXIC_PLANT_ALIASES packing', () => {
  it('expands to the Lab alias list minus the excluded scraper fragments', () => {
    // 原始 995 筆，扣掉 today / tomorrow / yesterday / bread 四個切碎產生的別名。
    expect(ASPCA_TOXIC_PLANT_ALIASES).toHaveLength(991);
  });

  it('covers the same distinct plant count', () => {
    const commonNames = new Set(
      ASPCA_TOXIC_PLANT_ALIASES.map((entry) => entry.commonName),
    );

    expect(commonNames.size).toBe(270);
  });

  it('rebuilds full ASPCA urls from the stored slug', () => {
    for (const entry of ASPCA_TOXIC_PLANT_ALIASES) {
      expect(entry.url).toMatch(
        /^https:\/\/www\.aspca\.org\/pet-care\/aspca-poison-control\/toxic-and-non-toxic-plants\/.+/,
      );
    }
  });

  it('keeps ambiguous at the alias level, not the plant level', () => {
    // 原始資料有 38 個植物的別名之間 ambiguous 不一致，若併到植物層會改變判定。
    // 排除碎片後為 37：Brunfelsia 的不一致本來就來自 Today(true) 與
    // Tomorrow/Yesterday(false)，移除後該植物的別名旗標一致。
    const byPlant = new Map<string, Set<boolean>>();
    for (const entry of ASPCA_TOXIC_PLANT_ALIASES) {
      const flags = byPlant.get(entry.commonName) ?? new Set<boolean>();
      flags.add(Boolean(entry.ambiguous));
      byPlant.set(entry.commonName, flags);
    }
    const mixed = Array.from(byPlant.values()).filter((flags) => flags.size > 1);

    expect(mixed.length).toBe(37);
  });

  it('preserves the three species scopes', () => {
    const scopes = new Map<string, number>();
    for (const entry of ASPCA_TOXIC_PLANT_ALIASES) {
      const key = [...(entry.toxicTo ?? [])].sort().join(',');
      scopes.set(key, (scopes.get(key) ?? 0) + 1);
    }

    // 被排除的四筆全屬犬貓皆毒，故僅 cat,dog 由 956 降為 952。
    expect(scopes.get('cat,dog')).toBe(952);
    expect(scopes.get('dog')).toBe(12);
    expect(scopes.get('cat')).toBe(27);
  });

  it('keeps the proper aliases of the plants whose fragments were excluded', () => {
    const byAlias = new Map(
      ASPCA_TOXIC_PLANT_ALIASES.map((entry) => [entry.alias.toLowerCase(), entry]),
    );

    // 排除碎片不能損失植物本身的覆蓋率。
    expect(byAlias.get('brunfelsia')).toBeDefined();
    expect(byAlias.get('lady-of-the-night')).toBeDefined();
    expect(byAlias.get('coleus')).toBeDefined();

    for (const fragment of ['today', 'tomorrow', 'yesterday', 'bread']) {
      expect(byAlias.has(fragment)).toBe(false);
    }
  });

  it('forces an ingestion cue for everyday words ASPCA left unflagged', () => {
    const orange = ASPCA_TOXIC_PLANT_ALIASES.find(
      (entry) => entry.alias.toLowerCase() === 'orange',
    );

    expect(orange).toBeDefined();
    expect(orange?.ambiguous).toBe(true);
  });
});

/**
 * 以下是對 Lab 原始資料的刻意分歧。Lab Python 引擎目前會把這些日常主訴
 * 判成 RED 並要求飼主立即送急診，屬於高危假陽性，此處修正並釘住行為。
 */
describe('scraper-fragment false positives that the Lab engine still has', () => {
  const benign = [
    'My dog ate his dinner today',
    'She ate breakfast today and seems fine',
    'Ate a little less today, no other issues',
    "I'll take him to the vet tomorrow",
    'He was limping yesterday but is better now',
    'Booking a grooming appointment for tomorrow',
    'My dog loves his orange ball',
    'My dog ate bread this morning',
  ];

  for (const complaint of benign) {
    it(`does not raise a toxic plant alert for "${complaint}"`, () => {
      const result = evaluateRedLight(
        { species: 'dog', chiefComplaint: complaint },
        { matchToxicPlant },
      );

      expect(result.alerts.some((alert) => alert.code === 'aspca_toxic_plant')).toBe(
        false,
      );
      expect(result.intercept).toBe(false);
    });
  }

  it('still intercepts when the plant is named properly', () => {
    const result = evaluateRedLight(
      {
        species: 'dog',
        chiefComplaint: 'My dog ate a Brunfelsia flower today',
      },
      { matchToxicPlant },
    );

    expect(result.status).toBe('RED');
    expect(result.matchedRedFlags).toEqual(['Brunfelsia']);
  });
});

describe('toxic plant matching parity with the Lab Python engine', () => {
  const goldens = [
    {
      name: 'cat that ate lily leaves',
      species: 'cat',
      complaint: '猫吃了百合叶子，现在在吐',
      status: 'RED',
      codes: ['aspca_toxic_plant'],
      flags: ['百合'],
      observed: '百合',
      commonName: 'Amaryllis',
    },
    {
      name: 'dog that chewed sago palm',
      species: 'dog',
      complaint: 'Dog chewed sago palm seeds this morning',
      status: 'RED',
      codes: ['aspca_toxic_plant'],
      flags: ['sago palm'],
      observed: 'sago palm',
      commonName: 'Coontie Palm',
    },
    {
      name: 'apple mentioned without ingestion',
      species: 'dog',
      complaint: 'We have an apple tree in the backyard',
      status: 'GREEN',
      codes: [],
      flags: [],
      observed: null,
      commonName: null,
    },
    {
      name: 'apple actually eaten',
      species: 'dog',
      complaint: 'My dog ate an apple core',
      status: 'RED',
      codes: ['aspca_toxic_plant'],
      flags: ['apple'],
      observed: 'apple',
      commonName: 'Apple',
    },
    {
      name: 'aloe vera chewed',
      species: 'dog',
      complaint: 'Puppy chewed aloe vera leaf',
      status: 'RED',
      codes: ['aspca_toxic_plant'],
      flags: ['aloe vera'],
      observed: 'aloe vera',
      commonName: 'Aloe',
    },
    {
      name: 'tulip bulb eaten by cat',
      species: 'cat',
      complaint: 'Cat ate tulip bulb',
      status: 'RED',
      codes: ['aspca_toxic_plant'],
      flags: ['tulip'],
      observed: 'tulip',
      commonName: 'Tulip',
    },
    {
      name: 'onion in Chinese hits the food rule, not the plant list',
      species: 'dog',
      complaint: '狗狗误食洋葱',
      status: 'YELLOW',
      codes: ['toxic_food_exposure'],
      flags: ['吃了洋葱/蒜'],
      observed: null,
      commonName: null,
    },
  ];

  for (const golden of goldens) {
    it(`matches Python for ${golden.name}`, () => {
      const result = evaluateRedLight(
        { species: golden.species, chiefComplaint: golden.complaint },
        { matchToxicPlant },
      );

      expect(result.status).toBe(golden.status);
      expect(result.alerts.map((alert) => alert.code)).toEqual(golden.codes);
      expect(result.matchedRedFlags).toEqual(golden.flags);

      const plant = result.alerts.find((alert) => alert.code === 'aspca_toxic_plant');
      if (golden.observed === null) {
        expect(plant).toBeUndefined();
      } else {
        expect(plant?.observed).toBe(golden.observed);
        expect(plant?.reference?.common_name).toBe(golden.commonName);
      }
    });
  }

  it('honours species scope when the plant is listed for one species only', () => {
    // Hemerocallis graminea（Orange Day Lily）僅對貓有毒，Python 對這句的判定為
    // cat=RED / dog=GREEN。
    const complaint = 'My pet ate Hemerocallis graminea from the garden';
    const forCat = evaluateRedLight(
      { species: 'cat', chiefComplaint: complaint },
      { matchToxicPlant },
    );
    const forDog = evaluateRedLight(
      { species: 'dog', chiefComplaint: complaint },
      { matchToxicPlant },
    );

    expect(forCat.status).toBe('RED');
    expect(forCat.matchedRedFlags).toEqual(['Hemerocallis graminea']);
    expect(forDog.status).toBe('GREEN');
    expect(forDog.alerts).toEqual([]);
  });

  it('stays inside the latency budget with all 995 aliases compiled', () => {
    const result = evaluateRedLight(
      { species: 'dog', chiefComplaint: 'Dog chewed sago palm seeds this morning' },
      { matchToxicPlant },
    );

    expect(result.elapsedMs).toBeLessThan(500);
  });
});
