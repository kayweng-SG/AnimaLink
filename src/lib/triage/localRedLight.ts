/**
 * 本地 Red-Light 分流，取代對 Anima-RAG-Lab FastAPI 的 HTTP 外呼。
 *
 * 規則引擎是純函式，判定不需要網路，因此攔截延遲從一次跨服務往返降為零。
 * 毒物別名約 40KB，以動態 import 切成獨立 chunk：首屏不載，第一次送出訊息
 * 時才取回，編譯後的比對器快取在模組層，後續訊息直接命中。
 */

import { logger } from '@/lib/logger';
import { evaluateRedLight } from '@shared/redLight/evaluateRedLight';
import {
  createToxicPlantMatcher,
  noToxicPlantMatcher,
  type ToxicPlantMatcher,
} from '@shared/redLight/toxicPlants';
import type { RedLightResult } from '@shared/redLight/types';

export { TRIAGE_DISCLAIMER, formatRedInterceptContent } from '@/lib/triage/triageBanner';

let matcherPromise: Promise<ToxicPlantMatcher> | null = null;

function loadToxicPlantMatcher(): Promise<ToxicPlantMatcher> {
  const cached = matcherPromise;
  if (cached) return cached;

  const pending = import('@shared/redLight/toxicPlantAliases')
    .then(({ ASPCA_TOXIC_PLANT_ALIASES }) =>
      createToxicPlantMatcher(ASPCA_TOXIC_PLANT_ALIASES),
    )
    .catch((error: unknown) => {
      // 別名載不到時仍須判體徵與症狀，不能讓整條分流失效；清空快取以便下次重試。
      logger.error('毒物別名載入失敗，本次分流略過植物比對', error);
      matcherPromise = null;
      return noToxicPlantMatcher;
    });

  matcherPromise = pending;
  return pending;
}

/**
 * 聊天情境只有飼主的自由文字，沒有體徵數值。
 *
 * species 刻意不指定：AnimaLink 的 pet_profile 沒有物種欄位，而比對器僅在
 * species 明確為 dog / cat 時做物種過濾。硬填 'dog' 會讓僅對貓有毒的植物
 * （例如百合）不再命中，寧可維持最高敏感度。
 */
export async function evaluateChatTriage(
  complaint: string,
): Promise<RedLightResult> {
  const matchToxicPlant = await loadToxicPlantMatcher();

  return evaluateRedLight(
    { species: 'unknown', chiefComplaint: complaint },
    { matchToxicPlant },
  );
}
