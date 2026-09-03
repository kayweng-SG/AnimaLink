export type ChunkFeedbackStat = {
  chunkId: string;
  userUp: number;
  userDown: number;
  globalUp: number;
  globalDown: number;
};

const USER_WEIGHT = 0.06;
const GLOBAL_WEIGHT = 0.015;
const ADJUST_CLAMP = 0.15;

/** 傳統加權：飼主自己的讚踩權重大於全體，結果夾在 ±0.15。 */
export function feedbackAdjustment(stat: ChunkFeedbackStat): number {
  const userNet = stat.userUp - stat.userDown;
  const globalNet = stat.globalUp - stat.globalDown;
  const raw = userNet * USER_WEIGHT + globalNet * GLOBAL_WEIGHT;
  return Math.max(-ADJUST_CLAMP, Math.min(ADJUST_CLAMP, raw));
}

export function rerankByCitationFeedback<
  T extends { chunkId?: string; similarity: number },
>(rows: T[], stats: ChunkFeedbackStat[], keep: number): T[] {
  const byId = new Map(stats.map((stat) => [stat.chunkId, stat]));
  const limit = Math.max(1, keep);

  return [...rows]
    .map((row) => {
      const stat = row.chunkId ? byId.get(row.chunkId) : undefined;
      return {
        row,
        adjusted: stat
          ? row.similarity + feedbackAdjustment(stat)
          : row.similarity,
      };
    })
    .sort((a, b) => b.adjusted - a.adjusted)
    .slice(0, limit)
    .map((item) => item.row);
}

export function extractCitationChunkIds(
  citations: Array<{ chunkId?: string | null }>,
): string[] {
  const ids = new Set<string>();
  for (const cite of citations) {
    const id = cite.chunkId?.trim();
    if (id) ids.add(id);
  }
  return [...ids];
}
