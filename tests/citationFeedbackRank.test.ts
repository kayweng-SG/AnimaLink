import { describe, expect, it } from 'vitest';
import {
  extractCitationChunkIds,
  feedbackAdjustment,
  rerankByCitationFeedback,
} from '@shared/rag/citationFeedbackRank';

describe('citationFeedbackRank', () => {
  it('boosts a chunk the owner marked helpful', () => {
    const adj = feedbackAdjustment({
      chunkId: 'otitis-1',
      userUp: 1,
      userDown: 0,
      globalUp: 1,
      globalDown: 0,
    });
    expect(adj).toBeGreaterThan(0);
    expect(adj).toBeLessThanOrEqual(0.15);
  });

  it('penalizes a downvoted chunk and reorders Mega retrieval', () => {
    const ranked = rerankByCitationFeedback(
      [
        { chunkId: 'noise-1', similarity: 0.52 },
        { chunkId: 'otitis-1', similarity: 0.5 },
      ],
      [
        {
          chunkId: 'noise-1',
          userUp: 0,
          userDown: 2,
          globalUp: 0,
          globalDown: 2,
        },
        {
          chunkId: 'otitis-1',
          userUp: 1,
          userDown: 0,
          globalUp: 1,
          globalDown: 0,
        },
      ],
      2,
    );

    expect(ranked[0]?.chunkId).toBe('otitis-1');
  });

  it('extracts unique chunk ids and skips first-party rows', () => {
    expect(
      extractCitationChunkIds([
        { chunkId: 'otitis-1' },
        { chunkId: 'otitis-1' },
        { chunkId: null },
        {},
      ]),
    ).toEqual(['otitis-1']);
  });
});
