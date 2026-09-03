import {
  EXTRACTION_PATTERNS,
  INGESTION_CUE_PATTERN,
  INGESTION_OBJECT_PATTERN,
  MENTAL_STATUS_PATTERNS,
  TOXIC_FOOD_PATTERNS,
  isFullMatch,
  matchAllOf,
} from './patterns.ts';
import { normalizeCjkVariants } from './normalizeCjk.ts';

/**
 * 從飼主自由文字中萃取已知的分流症狀片語，供 UI chip 顯示。
 * 移植自 scripts/03_red_light_intercept.py 的 extract_symptom_keywords。
 */
export function extractSymptomKeywords(...texts: (string | null | undefined)[]): string[] {
  const original = texts
    .filter((part): part is string => Boolean(part))
    .join(' ')
    .trim();
  if (!original) return [];

  // 樣式為簡體；正規化後比對，命中文字仍從原文切出。
  const blob = normalizeCjkVariants(original);

  const found: string[] = [];
  const seen = new Set<string>();

  const add = (phrase: string | null | undefined): void => {
    const value = (phrase ?? '').trim();
    if (!value) return;
    // 裸動詞（「吃了」）本身不該成為症狀 chip。
    if (isFullMatch(INGESTION_CUE_PATTERN, value)) return;
    const key = value.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      found.push(value);
    }
  };

  for (const { pattern, label } of TOXIC_FOOD_PATTERNS) {
    if (pattern.test(blob)) add(label);
  }

  for (const match of matchAllOf(INGESTION_OBJECT_PATTERN, blob)) {
    const cjkObject = match[1];
    const asciiObject = match[2];
    const object = (cjkObject || asciiObject || '').trim();
    if (!object) continue;
    add(cjkObject ? `吃了${object}` : `ate ${object}`);
  }

  for (const { pattern, label } of MENTAL_STATUS_PATTERNS) {
    if (!pattern.test(blob)) continue;
    // 兩者都會命中時，保留較具體的神志描述。
    if (found.some((existing) => label !== existing && existing.includes(label))) {
      continue;
    }
    if (found.some((existing) => existing !== label && label.includes(existing))) {
      // 以較長者取代較短者（仍清醒 → 仍清醒能走）。
      const kept = found.filter(
        (existing) => !(existing !== label && label.includes(existing)),
      );
      found.length = 0;
      found.push(...kept);
      seen.clear();
      for (const existing of found) seen.add(existing.toLowerCase());
    }
    add(label);
  }

  for (const pattern of EXTRACTION_PATTERNS) {
    for (const match of matchAllOf(pattern, blob)) {
      const start = match.index;
      if (start === undefined) continue;
      add(original.slice(start, start + match[0].length).trim());
    }
  }

  return found;
}
