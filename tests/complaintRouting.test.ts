import { describe, expect, it } from 'vitest';
import { expandComplaintToClinical } from '@shared/rag/expandComplaint';
import { retrievalModuleFor } from '@shared/rag/retrievalModule';

describe('retrievalModuleFor parity with Lab Python', () => {
  const goldens: { q: string; module: 'A' | 'B' | 'C' }[] = [
    { q: '狗狗一直抓耳朵', module: 'A' },
    { q: '狗狗誤食毒物，還在嘔吐', module: 'A' },
    { q: '中暑怎么办？散步后喘气', module: 'A' },
    { q: '拉布拉多成犬怎麼照顧', module: 'C' },
    { q: 'C-BARQ extraversion 是什麼', module: 'B' },
    { q: '比熊淚痕怎麼辦', module: 'C' },
    { q: '最近活動量下降怎麼辦', module: 'A' },
    { q: 'My dog keeps shaking his head and scratching ears', module: 'A' },
  ];

  for (const golden of goldens) {
    it(`routes "${golden.q}" to ${golden.module}`, () => {
      expect(retrievalModuleFor(golden.q)).toBe(golden.module);
    });
  }
});

describe('expandComplaintToClinical parity with Lab Python', () => {
  it('prefers ear infection terms over generic itch when the owner mentions ears', () => {
    expect(expandComplaintToClinical('狗狗一直抓耳朵')).toEqual([
      'otitis',
      'otorrhea',
      'ear infection',
    ]);
  });

  it('maps English ear scratching', () => {
    expect(
      expandComplaintToClinical(
        'My dog keeps shaking his head and scratching ears',
      ),
    ).toEqual(['otitis']);
  });

  it('returns nothing when no owner-complaint phrase matches', () => {
    expect(expandComplaintToClinical('最近活動量下降怎麼辦')).toEqual([]);
    expect(expandComplaintToClinical('C-BARQ extraversion 是什麼')).toEqual([]);
  });
});
