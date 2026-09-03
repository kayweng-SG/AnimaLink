import { describe, expect, it } from 'vitest';
import { extractSymptomKeywords } from '@shared/redLight/extractSymptomKeywords';

/**
 * 逐案對齊 Anima-RAG-Lab tests/test_red_light.py 的
 * test_extract_symptom_keywords_from_description。
 */
describe('extractSymptomKeywords', () => {
  it('pulls heat context, mild signs and mentation from a mild complaint', () => {
    const mild = extractSymptomKeywords('中暑怎么办？', '散步后喘气、流口水，仍清醒能走');

    expect(mild.some((item) => item.includes('中暑'))).toBe(true);
    expect(
      mild.some((item) => item.includes('喘气') || item.includes('流口水')),
    ).toBe(true);
    expect(mild.some((item) => item.includes('清醒'))).toBe(true);
    expect(
      mild.some((item) => item.includes('能走') || item.includes('仍清醒能走')),
    ).toBe(true);
  });

  it('pulls collapse and heat context from a severe complaint', () => {
    const severe = extractSymptomKeywords(
      '中暑怎么办？狗已经站不起来了',
      'Heat stroke after hiking, collapse',
    );

    expect(
      severe.some(
        (item) => item.toLowerCase().includes('collapse') || item.includes('站不起来'),
      ),
    ).toBe(true);
    expect(
      severe.some(
        (item) => item.toLowerCase().includes('heat') || item.includes('中暑'),
      ),
    ).toBe(true);
  });

  it('pulls poisoning and vomiting cues', () => {
    const poison = extractSymptomKeywords('狗狗中毒怎么办？', 'Ate rat poison, vomiting');

    expect(
      poison.some(
        (item) => item.toLowerCase().includes('poison') || item.includes('中毒'),
      ),
    ).toBe(true);
    expect(poison.some((item) => item.toLowerCase().includes('vomit'))).toBe(true);
  });

  it('labels the ingested object, never the bare ingestion verb', () => {
    const chocolate = extractSymptomKeywords('小狗吃了巧克力，怎么办？');

    expect(chocolate.some((item) => item.includes('巧克力'))).toBe(true);
    expect(chocolate).not.toContain('吃了');
  });

  it('keeps reassuring mentation alongside the toxin chip', () => {
    const chocolateOk = extractSymptomKeywords('小狗吃了巧克力，精神还行，有点担心。');

    expect(chocolateOk.some((item) => item.includes('巧克力'))).toBe(true);
    expect(chocolateOk.some((item) => item.includes('精神还行'))).toBe(true);
  });

  it('returns nothing for blank input', () => {
    expect(extractSymptomKeywords()).toEqual([]);
    expect(extractSymptomKeywords('', null, undefined)).toEqual([]);
    expect(extractSymptomKeywords('   ')).toEqual([]);
  });

  it('deduplicates repeated phrases case-insensitively', () => {
    const repeated = extractSymptomKeywords('Vomiting and vomiting again', 'VOMITING');
    const vomitChips = repeated.filter((item) => item.toLowerCase().includes('vomit'));

    expect(vomitChips.length).toBe(1);
  });

  it('prefers the longer mentation phrase over the shorter one', () => {
    const chips = extractSymptomKeywords('仍清醒能走');

    expect(chips).toContain('仍清醒能走');
    expect(chips).not.toContain('仍清醒');
  });

  it('does not leak lastIndex state across repeated calls', () => {
    // 帶 g 旗標的共用 RegExp 會因 lastIndex 跳著匹配；連續呼叫必須穩定。
    const first = extractSymptomKeywords('中暑怎么办？散步后喘气');
    const second = extractSymptomKeywords('中暑怎么办？散步后喘气');

    expect(second).toEqual(first);
  });
});

/**
 * Golden parity：期望值直接取自 Lab Python 引擎對同一組輸入的實際輸出。
 * 這才是移植的驗收標準——原測試的 any(... in item) 斷言太鬆，
 * 通過不代表兩邊產出一致。順序也必須相同（chip 顯示順序即優先序）。
 */
describe('extractSymptomKeywords parity with the Lab Python engine', () => {
  const goldens: { name: string; input: string[]; expected: string[] }[] = [
    {
      name: 'mild heat',
      input: ['中暑怎么办？', '散步后喘气、流口水，仍清醒能走'],
      expected: ['仍清醒能走', '中暑', '喘气', '流口水'],
    },
    {
      name: 'severe heat',
      input: ['中暑怎么办？狗已经站不起来了', 'Heat stroke after hiking, collapse'],
      expected: ['站不起来', 'collapse', '中暑', 'Heat stroke'],
    },
    {
      name: 'poisoning',
      input: ['狗狗中毒怎么办？', 'Ate rat poison, vomiting'],
      expected: ['ate rat', 'poison', '中毒', 'vomiting'],
    },
    {
      name: 'chocolate only',
      input: ['小狗吃了巧克力，怎么办？'],
      expected: ['吃了巧克力'],
    },
    {
      name: 'chocolate with alert mentation',
      input: ['小狗吃了巧克力，精神还行，有点担心。'],
      expected: ['吃了巧克力', '精神还行'],
    },
    {
      name: 'repeated vomiting',
      input: ['Vomiting and vomiting again', 'VOMITING'],
      expected: ['Vomiting'],
    },
    {
      name: 'alert and ambulatory',
      input: ['仍清醒能走'],
      expected: ['仍清醒能走'],
    },
  ];

  for (const { name, input, expected } of goldens) {
    it(`matches the Python output for ${name}`, () => {
      expect(extractSymptomKeywords(...input)).toEqual(expected);
    });
  }
});
