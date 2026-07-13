import { describe, expect, it } from 'vitest';
import { getPetMbtiIllustrationAlt } from '@/data/petMbtiIllustrations';

describe('petMbtiIllustrations', () => {
  it('為 16 型提供無障礙替代文字', () => {
    const alt = getPetMbtiIllustrationAlt('ESTP');
    expect(alt).toContain('ESTP');
    expect(alt).toContain('極限運動狂熱者');
    expect(alt).toContain('運動犬');
  });
});
