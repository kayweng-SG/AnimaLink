import { INGESTION_CUE_PATTERN } from './patterns.ts';

/**
 * ASPCA 有毒植物比對（移植自 03_red_light_intercept.py 的 _match_toxic_plant）。
 *
 * 比對器以介面注入，讓引擎保持純函式：前端動態 import 壓縮後的別名表
 * （見 toxicPlantAliases.ts）以避開首屏成本，測試則注入小型 fixture。
 */

export type ToxicPlantAlias = {
  alias: string;
  /** 需搭配攝入線索才成立（如「apple」這種日常詞） */
  ambiguous?: boolean;
  commonName?: string;
  /** 空陣列代表不限物種 */
  toxicTo?: string[];
  url?: string | null;
};

export type ToxicPlantHit = {
  /** 實際命中的文字 */
  alias: string;
  /** 命中位置，供呼叫端自未正規化的原文取回顯示文字 */
  index: number;
  commonName: string;
  url?: string | null;
};

export type ToxicPlantMatcher = (
  text: string,
  species?: string | null,
) => ToxicPlantHit | null;

const CJK_RANGE = /[\u4e00-\u9fff]/;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

type CompiledAlias = {
  pattern: RegExp;
  ambiguous: boolean;
  commonName: string;
  toxicTo: string[];
  url?: string | null;
};

function compileAlias(entry: ToxicPlantAlias): CompiledAlias | null {
  const alias = (entry.alias ?? '').trim();
  if (alias.length < 2) return null;

  let pattern: RegExp;
  if (CJK_RANGE.test(alias)) {
    pattern = new RegExp(escapeRegExp(alias));
  } else {
    // Python 的 re.escape 會轉義空白，原碼再換成 \s+ 以容忍多個空白／tab。
    const escaped = escapeRegExp(alias.toLowerCase()).replace(/ /g, '\\s+');
    pattern = new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`, 'i');
  }

  return {
    pattern,
    ambiguous: Boolean(entry.ambiguous),
    commonName: entry.commonName || alias,
    toxicTo: entry.toxicTo ?? [],
    url: entry.url ?? null,
  };
}

/** 由別名清單建立比對器；別名順序即優先序，命中第一筆即回傳。 */
export function createToxicPlantMatcher(
  aliases: readonly ToxicPlantAlias[],
): ToxicPlantMatcher {
  const compiled = aliases
    .map(compileAlias)
    .filter((entry): entry is CompiledAlias => entry !== null);

  return (text: string, species?: string | null): ToxicPlantHit | null => {
    if (!text || compiled.length === 0) return null;

    const hasIngestion = INGESTION_CUE_PATTERN.test(text);
    const speciesNorm = (species ?? '').trim().toLowerCase();

    for (const entry of compiled) {
      const toxicTo = entry.toxicTo.map((value) => value.toLowerCase());
      // 明確標示物種且不含本物種時跳過；未標示則視為不限物種。
      if (
        (speciesNorm === 'dog' || speciesNorm === 'cat') &&
        toxicTo.length > 0 &&
        !toxicTo.includes(speciesNorm)
      ) {
        continue;
      }

      const match = entry.pattern.exec(text);
      if (!match) continue;
      // 日常詞（apple、onion 等）必須有攝入動作才算暴露。
      if (entry.ambiguous && !hasIngestion) continue;

      return {
        alias: match[0],
        index: match.index,
        commonName: entry.commonName,
        url: entry.url,
      };
    }
    return null;
  };
}

/** 未配置清單時的空比對器，讓引擎在缺資料時優雅降級而非崩潰。 */
export const noToxicPlantMatcher: ToxicPlantMatcher = () => null;
